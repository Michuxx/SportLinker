using Application.Abstractions.Authentication;
using Application.Abstractions.Data;
using Application.Abstractions.Messaging;
using Application.Abstractions.Security;
using Application.Abstractions.Storage;
using Domain.Abstractions;
using Domain.Abstractions.Interfaces;
using Infrastructure.Authentication;
using Infrastructure.Database;
using Infrastructure.Database.Seeding;
using Infrastructure.Messaging.Outbox;
using Infrastructure.Messaging.Presence;
using Infrastructure.Messaging.RabbitMq;
using Infrastructure.Repositories;
using Infrastructure.Security;
using Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
            string connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new ArgumentNullException("Brak connection stringa 'Database' w appsettings.json");

            services.AddDbContext<ApplicationDbContext>(options =>
                options
                    .UseSqlServer(connectionString)
                    .UseSeeding((context, _) =>
                    {
                        context.Database.ExecuteSqlRaw(SportsSeeder.Sql);
                    })
                    .UseAsyncSeeding(async (context, _, cancellationToken) =>
                    {
                        await context.Database.ExecuteSqlRawAsync(
                            SportsSeeder.Sql,
                            cancellationToken);
                    }));

            services.AddHttpContextAccessor();

            services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ApplicationDbContext>());

            services.AddSingleton<ISqlConnectionFactory, SqlConnectionFactory>();
            services.AddSingleton<IPasswordHasher, PasswordHasher>();
            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IImageStorageService, ImageStorageService>();
            services.AddScoped<IOfferRepository, OfferRepository>();
            services.AddScoped<IFriendshipRepository, FriendshipRepository>();
            services.AddScoped<IMessageRepository, MessageRepository>();
            services.AddScoped<INotificationRepository, NotificationRepository>();
            services.AddScoped<MessageSentDispatcher>();
            services.AddScoped<UserNotificationCreatedDispatcher>();

            services.AddScoped<IUserLastSeenWriter, UserLastSeenWriter>();

            services.AddSingleton<IJwtProvider, JwtProvider>();
            services.AddSingleton<ICurrentUser, CurrentUser>();
            services.AddSingleton<IOutboxPublisher, RabbitMqOutboxPublisher>();
            services.AddSingleton<IUserPresenceStore, InMemoryUserPresenceStore>();

            services.Configure<RabbitMqOptions>(configuration.GetSection(RabbitMqOptions.SectionName));
            services.AddHostedService<OutboxProcessor>();
            services.AddHostedService<MessageSentConsumer>();
            services.AddHostedService<UserNotificationCreatedConsumer>();

            return services;
        }
    }
}
