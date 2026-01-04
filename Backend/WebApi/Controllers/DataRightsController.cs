namespace WebApi.Controllers;

using Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class DataRightsController : ControllerBase
{
    private readonly IDataRightsService _service;

    public DataRightsController(IDataRightsService service)
    {
        _service = service;
    }

    [HttpGet("me")]
    public async Task<IActionResult> DownloadUserData()
    {
        var userId = GetUserId();
        var json = await _service.GetUserDataJsonAsync(userId);
        var bytes = System.Text.Encoding.UTF8.GetBytes(json);
        return File(bytes, "application/json", "user_data.json");
    }

    [HttpPost("rectify")]
    public async Task<IActionResult> RequestRectification([FromBody] RequestDto request)
    {
        var userId = GetUserId();
        var result = await _service.RequestModificationAsync(userId, request.Details);
        return Ok(result);
    }

    [HttpPost("delete")]
    public async Task<IActionResult> RequestDeletion([FromBody] RequestDto request)
    {
        var userId = GetUserId();
        var result = await _service.RequestDeletionAsync(userId, request.Details);
        return Ok(result);
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var userId = GetUserId();
        var history = await _service.GetRequestHistoryAsync(userId);
        return Ok(history);
    }

    private string GetUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            throw new UnauthorizedAccessException("User ID not found in token");
        }
        return userId;
    }
}

public class RequestDto
{
    public string Details { get; set; }
}
