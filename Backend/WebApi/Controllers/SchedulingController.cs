using Microsoft.AspNetCore.Mvc;
using PrologConnector.Models;
using PrologConnector.Services;

namespace WebApi.Controllers;

[ApiController]
[Route("api/scheduling")]
[Produces("application/json")]
public class SchedulingController : ControllerBase
{
    private readonly ISchedulingService _schedulingService;
    private readonly ILogger<SchedulingController> _logger;

    public SchedulingController(ISchedulingService schedulingService, ILogger<SchedulingController> logger)
    {
        _schedulingService = schedulingService;
        _logger = logger;
    }

    /// <summary>
    /// Calculates the optimal order of vessels to minimize the total departure delay.
    /// </summary>
    [HttpPost("calculate-optimal-schedule")]
    [ProducesResponseType(typeof(ScheduleResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<ScheduleResponse> CalculateOptimalSchedule([FromBody] ScheduleRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        try
        {
            var result = _schedulingService.CalculateOptimalSchedule(request.Vessels);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to calculate optimal schedule");
            return Problem("Failed to calculate the optimal schedule.");
        }
    }
}
