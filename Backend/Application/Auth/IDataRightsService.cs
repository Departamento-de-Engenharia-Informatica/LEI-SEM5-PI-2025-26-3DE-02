namespace Application.Auth;

using Domain.Auth;

public interface IDataRightsService
{
    Task<string> GetUserDataJsonAsync(string userId);
    Task<DataRequestDto> RequestModificationAsync(string userId, string details);
    Task<DataRequestDto> RequestDeletionAsync(string userId, string details);
    Task<List<DataRequestDto>> GetRequestHistoryAsync(string userId);
}
