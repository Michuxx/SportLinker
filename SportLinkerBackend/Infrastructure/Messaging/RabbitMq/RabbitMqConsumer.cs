using Application.Messages.IntegrationEvents;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using System.Text.Json;

namespace Infrastructure.Messaging.RabbitMq
{
    public abstract class RabbitMqConsumer<TEvent>(
        IServiceScopeFactory scopeFactory, 
        IOptions<RabbitMqOptions> options, 
        ILogger<RabbitMqConsumer<TEvent>> logger) 
        : BackgroundService
        where TEvent : class
    {
        protected abstract string QueueName { get; }
        protected abstract string EventType { get; }
        protected RabbitMqOptions Settings { get; } = options.Value;

        protected abstract Task HandleAsync(
            TEvent integrationEvent,
            IServiceProvider serviceProvider,
            CancellationToken cancellationToken);

        protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ConsumeAsync(stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception exception)
                {
                    logger.LogError(
                        exception,
                        "Konsument RabbitMQ przerwał pracę. Ponowienie za 5 sekund.");
                }

                try
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(5),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
            }
        }

        private async Task ConsumeAsync(
        CancellationToken cancellationToken)
        {
            var settings = Settings;

            var factory = new ConnectionFactory
            {
                HostName = settings.HostName,
                Port = settings.Port,
                UserName = settings.UserName,
                Password = settings.Password,
                VirtualHost = settings.VirtualHost,
                AutomaticRecoveryEnabled = false
            };

            await using var connection = await factory.CreateConnectionAsync(
                cancellationToken: cancellationToken);

            await using var channel = await connection.CreateChannelAsync(
                cancellationToken: cancellationToken);

            await channel.ExchangeDeclareAsync(
                exchange: settings.ExchangeName,
                type: ExchangeType.Direct,
                durable: true,
                autoDelete: false,
                cancellationToken: cancellationToken);

            await channel.QueueDeclareAsync(
                queue: QueueName,
                durable: true,
                exclusive: false,
                autoDelete: false,
                cancellationToken: cancellationToken);

            await channel.QueueBindAsync(
                queue: QueueName,
                exchange: settings.ExchangeName,
                routingKey: EventType,
                cancellationToken: cancellationToken);

            await channel.BasicQosAsync(
                prefetchSize: 0,
                prefetchCount: 1,
                global: false,
                cancellationToken: cancellationToken);

            var failure = new TaskCompletionSource<Exception>(
                TaskCreationOptions.RunContinuationsAsynchronously);

            channel.ChannelShutdownAsync += (_, reason) =>
            {
                failure.TrySetResult(
                    new IOException($"Kanał RabbitMQ zamknięty: {reason.ReplyText}"));

                return Task.CompletedTask;
            };

            var consumer = new AsyncEventingBasicConsumer(channel);

            consumer.UnregisteredAsync += (_, _) =>
            {
                failure.TrySetResult(
                    new IOException("Subskrypcja RabbitMQ została anulowana."));

                return Task.CompletedTask;
            };

            consumer.ReceivedAsync += async (_, delivery) =>
            {
                try
                {
                    if (delivery.BasicProperties.Type != EventType)
                    {
                        throw new InvalidOperationException(
                            "Nieobsługiwany typ komunikatu.");
                    }

                    var integrationEvent =
                        JsonSerializer.Deserialize<TEvent>(
                            delivery.Body.Span);

                    if (integrationEvent is null)
                    {
                        throw new JsonException(
                            "Nieprawidłowe dane zdarzenia.");
                    }

                    await using var scope =
                        scopeFactory.CreateAsyncScope();

                    await HandleAsync(
                        integrationEvent,
                        scope.ServiceProvider,
                        cancellationToken);

                    await channel.BasicAckAsync(
                        deliveryTag: delivery.DeliveryTag,
                        multiple: false,
                        cancellationToken: cancellationToken);
                }
                catch (Exception exception)
                {
                    failure.TrySetResult(exception);
                }
            };

            await channel.BasicConsumeAsync(
                queue: QueueName,
                autoAck: false,
                consumer: consumer,
                cancellationToken: cancellationToken);

            logger.LogInformation(
                "Konsument nasłuchuje kolejki {QueueName}.",
                QueueName);

            var exception = await failure.Task.WaitAsync(cancellationToken);

            throw new InvalidOperationException(
                "Obsługa subskrypcji RabbitMQ została przerwana.",
                exception);
        }
    }
}
