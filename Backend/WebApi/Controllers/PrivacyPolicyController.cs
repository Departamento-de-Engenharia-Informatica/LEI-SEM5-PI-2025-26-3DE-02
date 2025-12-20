using Application.PrivacyPolicy;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;
using WebApi.Middleware;

namespace WebApi.Controllers;

[ApiController]
[Route("api/privacy-policy")]
public class PrivacyPolicyController : ControllerBase
{
    private readonly IPrivacyPolicyService _privacyPolicyService;
    private readonly ILogger<PrivacyPolicyController> _logger;

    public PrivacyPolicyController(IPrivacyPolicyService privacyPolicyService, ILogger<PrivacyPolicyController> logger)
    {
        _privacyPolicyService = privacyPolicyService;
        _logger = logger;
    }

    [HttpGet("current")]
    [SkipAuthentication]
    public async Task<ActionResult<PrivacyPolicyDto>> GetCurrent()
    {
        var policy = await _privacyPolicyService.GetCurrentAsync();
        if (policy == null)
        {
            _logger.LogInformation("No privacy policy has been published yet");
            return NotFound(new { message = "Privacy policy not published" });
        }

        return Ok(policy);
    }

    [HttpGet("history")]
    [SkipAuthentication]
    public async Task<ActionResult<List<PrivacyPolicyHistoryItemDto>>> GetHistory()
    {
        var history = await _privacyPolicyService.GetHistoryAsync();
        return Ok(history);
    }

    [HttpPost]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<PrivacyPolicyDto>> Publish([FromBody] PublishPrivacyPolicyRequestDto request)
    {
        var policy = await _privacyPolicyService.PublishAsync(request);
        _logger.LogInformation("Privacy policy v{Version} published", policy.Version);
        return CreatedAtAction(nameof(GetCurrent), new { }, policy);
    }

    [HttpGet("status")]
    public async Task<ActionResult<PrivacyPolicyStatusDto>> GetStatus()
    {
        var userId = HttpContext.Items["UserId"] as string;
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized(new { message = "User id missing" });

        var status = await _privacyPolicyService.GetStatusAsync(userId);
        return Ok(status);
    }

    [HttpPost("acknowledge")]
    public async Task<IActionResult> Acknowledge([FromBody] AcknowledgePrivacyPolicyRequestDto request)
    {
        var userId = HttpContext.Items["UserId"] as string;
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized(new { message = "User id missing" });

        await _privacyPolicyService.AcknowledgeAsync(userId, request.Version);
        _logger.LogInformation("User {UserId} acknowledged privacy policy v{Version}", userId, request.Version);
        return NoContent();
    }
}
