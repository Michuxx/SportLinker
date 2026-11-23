using Domain.Abstractions.Interfaces;
using Domain.Entities;
using Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories
{
    internal sealed class UserRepository : IUserRepository
    {
        private readonly ApplicationDbContext _dbContext;
        public UserRepository(ApplicationDbContext dbContext)
        {
            _dbContext = dbContext;
        }
        public void AddUser(User user)
        {
            _dbContext.Users.Add(user);
        }

        public async Task<User?> GetUserByEmailAsync(string email, CancellationToken cancellationToken)
        {
            return await _dbContext.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
        }

        public async Task<RefreshToken?> GetRefreshTokenAsync(string refreshToken, CancellationToken cancellationToken)
        {
            return await _dbContext.RefreshTokens
                .Include(rt => rt.User)
                .FirstOrDefaultAsync(rt => rt.Token == refreshToken, cancellationToken);
        }

        public async Task<bool> IsUserWithEmailExists(string email, CancellationToken cancellationToken)
        {
            return await _dbContext.Users.AnyAsync(x => x.Email == email);
        }

        public Task<string?> GetUserNameAsync(int userId, CancellationToken cancellationToken)
        {
            return _dbContext.Users
                .Where(user => user.Id == userId)
                .Select(user => user.PersonalData.Name)
                .SingleOrDefaultAsync(cancellationToken);
        }

        public async Task<User?> GetUserByIdAsync(int userId, CancellationToken cancellationToken)
        {
            return await _dbContext.Users
                .Include(u => u.Location)
                .Include(u => u.FavouriteUserSports)
                .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        }

        public void DeleteUser(User user)
        {
            _dbContext.Remove(user);
        }
    }
}
