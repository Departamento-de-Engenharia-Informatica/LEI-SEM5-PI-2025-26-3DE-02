using Application.Auth;
using Application.Auth.Dtos;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ILogger<UserController> _logger;

    public UserController(IUserService userService, ILogger<UserController> logger)
    {
        _userService = userService;
        _logger = logger;
    }

    [HttpGet]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<List<UserDto>>> GetAllUsers()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpGet("{id}")]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<UserDto>> GetUser(string id)
    {
        var user = await _userService.GetUserByIdAsync(id);
        if (user == null)
            return NotFound();

        return Ok(user);
    }

    [HttpPut("{id}/role")]
    [AuthorizeRole("Administrator")]
    public async Task<ActionResult<UserDto>> UpdateUserRole(string id, [FromBody] UpdateUserRoleDto dto)
    {
        var user = await _userService.UpdateUserRoleAsync(id, dto.Role);
        _logger.LogInformation("Admin updated user {UserId} role to {Role}", id, dto.Role);
        return Ok(user);
    }

    [HttpDelete("{id}")]
    [AuthorizeRole("Administrator")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        await _userService.DeleteUserAsync(id);
        _logger.LogInformation("Admin deleted user {UserId}", id);
        return NoContent();
    }
}
