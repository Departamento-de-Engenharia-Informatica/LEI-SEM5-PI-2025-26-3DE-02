using Application.Auth;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IAuthenticationService _authService;
    private readonly ILogger<UserController> _logger;

    public UserController(
        IAuthenticationService authService,
        ILogger<UserController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    [HttpGet]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<List<UserDto>>> GetAllUsers()
    {
        var users = await _authService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpPost]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<UserDto>> CreateUser([FromBody] CreateUserDto dto)
    {
        var user = await _authService.CreateUserAsync(dto);
        
        await _authService.CreateActivationTokenAsync(user.Id);
        
        _logger.LogInformation("Admin created user {Email} with role {Role}", dto.Email, dto.Role);
        return CreatedAtAction(nameof(GetUser), new { id = user.Id }, user);
    }

    [HttpGet("{id}")]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<UserDto>> GetUser(string id)
    {
        var user = await _authService.GetUserByIdAsync(id);
        if (user == null)
            return NotFound();

        return Ok(user);
    }

    [HttpPut("{id}/role")]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<UserDto>> UpdateUserRole(string id, [FromBody] UpdateUserRoleDto dto)
    {
        var user = await _authService.UpdateUserRoleAsync(id, dto.Role);
        _logger.LogInformation("Admin updated user {UserId} role to {Role}", id, dto.Role);
        return Ok(user);
    }

    [HttpDelete("{id}")]
    [AuthorizeRole("Administrator")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        await _authService.DeleteUserAsync(id);
        _logger.LogInformation("Admin deleted user {UserId}", id);
        return NoContent();
    }

    [HttpPost("{id}/cancel-activation")]
    [AuthorizeRole("Administrator")]
    public async Task<IActionResult> CancelActivation(string id)
    {
        await _authService.CancelUserActivationAsync(id);
        _logger.LogInformation("Admin cancelled activation for user {UserId}", id);
        return NoContent();
    }
}
