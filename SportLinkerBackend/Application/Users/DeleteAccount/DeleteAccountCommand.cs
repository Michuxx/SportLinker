using Application.Abstractions;
using Domain.Abstractions;

namespace Application.Users.DeleteAccount
{
    public sealed record DeleteAccountCommand : ICommand<Result<bool>>
    {
    }
}
