using System.Text.Json;
using Application.Notifications.IntegrationEvents;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Infrastructure.Messaging.RabbitMq;

public sealed class UserNotificationCreatedConsumer(
    IServiceScopeFactory scopeFactory,
    IOptions<RabbitMqOptions> options,
    ILogger<UserNotificationCreatedConsumer> logger)
    : RabbitMqConsumer<UserNotificationCreated>(
        scopeFactory, options, logger)
{
    protected override string QueueName =>
        Settings.NotificationQueueName;

    protected override string EventType =>
        UserNotificationCreated.EventType;

    protected override async Task HandleAsync(
        UserNotificationCreated integrationEvent,
        IServiceProvider serviceProvider,
        CancellationToken cancellationToken)
    {
        if (integrationEvent.NotificationUserId <= 0 ||
            integrationEvent.UserId <= 0)
        {
            throw new JsonException(
                "Nieprawidłowe dane zdarzenia powiadomienia.");
        }

        var dispatcher = serviceProvider
            .GetRequiredService<UserNotificationCreatedDispatcher>();

        await dispatcher.DispatchAsync(
            integrationEvent,
            cancellationToken);
    }
}