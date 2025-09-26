using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Backend.Application.Staff;
using Backend.Domain.Staff;
using System.Collections.Generic;

namespace Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class QualificationsController : ControllerBase
    {
        private readonly QualificationService _service;
        public QualificationsController(QualificationService service)
        {
            _service = service;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateQualificationCommand cmd)
        {
            try
            {
                var qualification = await _service.CreateQualificationAsync(cmd);
                return CreatedAtAction(nameof(GetById), new { id = qualification.Id }, qualification);
            }
            catch (QualificationAlreadyExistsException ex)
            {
                return Conflict(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateQualificationCommand cmd)
        {
            if (id != cmd.Id)
                return BadRequest(new { error = "Id mismatch." });
            try
            {
                var qualification = await _service.UpdateQualificationAsync(cmd);
                return Ok(qualification);
            }
            catch (QualificationNotFoundException ex)
            {
                return NotFound(new { error = ex.Message });
            }
            catch (QualificationAlreadyExistsException ex)
            {
                return Conflict(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        [HttpGet]
        public async Task<ActionResult<List<Qualification>>> Search([FromQuery] string? code = null, [FromQuery] string? name = null)
        {
            var result = await _service.SearchQualificationsAsync(code, name);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Qualification>> GetById(Guid id)
        {
            var result = await _service.SearchQualificationsAsync(null, null);
            var qualification = result.Find(q => q.Id == id);
            if (qualification == null)
                return NotFound();
            return Ok(qualification);
        }
    }
}
