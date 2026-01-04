namespace Application.Auth;

using Domain.Auth;
using Domain.Shared;
using System.Text.Json;

public class DataRightsService : IDataRightsService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDataRequestRepository _dataRequestRepo;
    private readonly IUserRepository _userRepo;

    public DataRightsService(IUnitOfWork unitOfWork, IDataRequestRepository dataRequestRepo, IUserRepository userRepo)
    {
        _unitOfWork = unitOfWork;
        _dataRequestRepo = dataRequestRepo;
        _userRepo = userRepo;
    }

    public async Task<string> GetUserDataJsonAsync(string userId)
    {
        var uid = new UserId(userId);
        var user = await _userRepo.GetByIdAsync(uid);
        if (user == null)
        {
            throw new Exception("User not found");
        }

        // Gather all user related data
        // For compliance, we should gather everything we have on them.
        // Currently starting with User entity info.
        // Ideally we would fetch logs, activity etc if linked explicitly.
        
        var userData = new
        {
            UserProfile = new
            {
                user.Id,
                user.Name,
                user.Email,
                user.Role,
                user.CreatedAt,
                user.LastLoginAt,
                user.IsActive
            },
            // Add other data sections here as the system grows
            ExportedAt = DateTime.UtcNow
        };

        return JsonSerializer.Serialize(userData, new JsonSerializerOptions { WriteIndented = true });
    }

    public async Task<DataRequestDto> RequestModificationAsync(string userId, string details)
    {
        var uid = new UserId(userId);
        var request = new DataRequest(uid, DataRequestType.Rectification, details);
        
        await _dataRequestRepo.AddAsync(request);
        await _unitOfWork.CommitAsync();

        return DataRequestDto.FromEntity(request);
    }

    public async Task<DataRequestDto> RequestDeletionAsync(string userId, string details)
    {
        var uid = new UserId(userId);
        var request = new DataRequest(uid, DataRequestType.Deletion, details);
        
        await _dataRequestRepo.AddAsync(request);
        await _unitOfWork.CommitAsync();

        return DataRequestDto.FromEntity(request);
    }

    public async Task<List<DataRequestDto>> GetRequestHistoryAsync(string userId)
    {
        var uid = new UserId(userId);
        var requests = await _dataRequestRepo.GetByUserIdAsync(uid);
        return requests.Select(DataRequestDto.FromEntity).ToList();
    }
}
