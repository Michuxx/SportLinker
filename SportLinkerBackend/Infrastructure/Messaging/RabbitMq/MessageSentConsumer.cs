using System.Text.Json;
using Application.Messages.IntegrationEvents;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Infrastructure.Messaging.RabbitMq;

public sealed class MessageSentConsumer(
    IServiceScopeFactory scopeFactory,
    IOptions<RabbitMqOptions> options,
    ILogger<MessageSentConsumer> logger)
    : RabbitMqConsumer<MessageSentIntegrationEvent>(
        scopeFactory, options, logger)
{
    protected override string QueueName =>
        Settings.QueueName;

    protected override string EventType =>
        MessageSentIntegrationEvent.EventType;

    protected override async Task HandleAsync(
        MessageSentIntegrationEvent integrationEvent,
        IServiceProvider serviceProvider,
        CancellationToken cancellationToken)
    {
        if (integrationEvent.MessageId <= 0 ||
            integrationEvent.ConversationId <= 0)
        {
            throw new JsonException(
                "Nieprawidłowe dane zdarzenia wiadomości.");
        }

        var dispatcher = serviceProvider
            .GetRequiredService<MessageSentDispatcher>();

        await dispatcher.DispatchAsync(
            integrationEvent,
            cancellationToken);
    }
}