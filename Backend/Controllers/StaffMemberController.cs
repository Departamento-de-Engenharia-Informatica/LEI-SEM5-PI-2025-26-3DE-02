using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Backend.Application.Staff;
using Backend.Domain.Staff;

namespace Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class StaffMemberController : ControllerBase
    {
        private readonly IStaffMemberService _service;
        public StaffMemberController(IStaffMemberService service)
        {
            _service = service;
        }

        [HttpPost]
        public async Task<IActionResult> Register([FromBody] RegisterStaffMemberRequest request)
        {
            if (request.DaysOfWeek == null)
                return BadRequest("DaysOfWeek is required.");
            var staff = await _service.RegisterStaffMemberAsync(
                request.Id ?? string.Empty,
                request.ShortName ?? string.Empty,
                new Email(request.Email ?? string.Empty),
                new Phone(request.Phone ?? string.Empty),
                new List<string>(), // No qualifications
                new OperationalWindow(request.DaysOfWeek, request.StartHour, request.EndHour)
            );
            return CreatedAtAction(nameof(GetById), new { id = staff.Id }, staff);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] UpdateStaffMemberRequest request)
        {
            if (request.DaysOfWeek == null)
                return BadRequest("DaysOfWeek is required.");
            var staff = await _service.UpdateStaffMemberAsync(
                id,
                request.ShortName ?? string.Empty,
                new Email(request.Email ?? string.Empty),
                new Phone(request.Phone ?? string.Empty),
                new List<string>(), // No qualifications
                new OperationalWindow(request.DaysOfWeek, request.StartHour, request.EndHour)
            );
            return Ok(staff);
        }

        [HttpPatch("{id}/deactivate")]
        public async Task<IActionResult> Deactivate(string id)
        {
            await _service.DeactivateStaffMemberAsync(id);
            return Ok();
        }

        [HttpPatch("{id}/reactivate")]
        public async Task<IActionResult> Reactivate(string id)
        {
            await _service.ReactivateStaffMemberAsync(id);
            return Ok();
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var staff = await _service.GetStaffMemberByIdAsync(id);
            if (staff == null) return NotFound();
            return Ok(staff);
        }

        [HttpGet]
        public async Task<IActionResult> Search([FromQuery] string? id = null, [FromQuery] string? name = null, [FromQuery] StaffStatus? status = null)
        {
            var filter = new StaffMemberFilter { Id = id, Name = name, Status = status };
            var result = await _service.SearchStaffMembersAsync(filter);
            return Ok(result);
        }
    }

    public class RegisterStaffMemberRequest
    {
    public string? Id { get; set; }
    public string? ShortName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    // Qualifications removed
    public List<System.DayOfWeek>? DaysOfWeek { get; set; }
        public System.TimeSpan StartHour { get; set; }
        public System.TimeSpan EndHour { get; set; }
    }

    public class UpdateStaffMemberRequest
    {
    public string? ShortName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    // Qualifications removed
    public List<System.DayOfWeek>? DaysOfWeek { get; set; }
        public System.TimeSpan StartHour { get; set; }
        public System.TimeSpan EndHour { get; set; }
    }
}
