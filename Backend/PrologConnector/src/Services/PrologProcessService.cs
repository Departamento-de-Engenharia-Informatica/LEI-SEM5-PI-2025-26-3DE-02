using System.Diagnostics;
using System.Text;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PrologConnector.Models;

namespace PrologConnector.Services;

public sealed class PrologProcessService : ISchedulingService
{
    private readonly ILogger<PrologProcessService> _logger;
    private readonly string _scriptPath;
    private readonly string? _swiPrologHome;
    private readonly string _swiplExecutable;

    public PrologProcessService(IOptions<PrologSettings> options, ILogger<PrologProcessService> logger)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(logger);

        _logger = logger;
        var settings = options.Value ?? throw new ArgumentException("Prolog settings are required.");
        _scriptPath = ResolveScriptPath(settings.ScriptPath);
        _swiPrologHome = settings.SwiPrologHome;
        _swiplExecutable = ResolveSwiplExecutable(_swiPrologHome);
    }

    public ScheduleResponse CalculateOptimalSchedule(List<VesselData> vessels)
    {
        ArgumentNullException.ThrowIfNull(vessels);
        if (vessels.Count == 0)
        {
            throw new ArgumentException("At least one vessel is required to calculate the schedule.", nameof(vessels));
        }

        // Create a temporary Prolog script that consults the algorithm and asserts facts, then runs the query
        var tempFile = Path.Combine(Path.GetTempPath(), $"prolog_run_{Guid.NewGuid():N}.pl");
        try
        {
            var sb = new StringBuilder();
            // Ensure scheduler.pl is consulted with an absolute path
            var normalized = _scriptPath.Replace("\\", "/");
            sb.AppendLine($":- initialization(main).");
            sb.AppendLine($"main :- consult('{normalized}'), run, halt.");

            // Define run/0 which asserts facts and executes the scheduling predicate
            sb.AppendLine("run :-");

            for (var i = 0; i < vessels.Count; i++)
            {
                var v = vessels[i];
                ValidateVessel(v);
                var idEsc = v.Id.Replace("'", "\\'");
                sb.AppendLine($"  assertz(vessel('{idEsc}',{v.ArrivalTime},{v.DesiredDepartureTime},{v.UnloadTime},{v.LoadTime})),");
            }

            // Remove trailing comma and end the clause by running the query and printing result
            sb.AppendLine("  find_optimal_schedule(Sequence,Delay),");
            sb.AppendLine("  format('~w|~w',[Sequence,Delay]), nl.");

            File.WriteAllText(tempFile, sb.ToString(), Encoding.UTF8);

            var psi = new ProcessStartInfo
            {
                FileName = _swiplExecutable,
                Arguments = $"-q -s \"{tempFile}\" -t halt",
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            };

            Process? proc = null;
            try
            {
                proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start swipl process.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to start swipl process. Tried executable: {exe}", _swiplExecutable);
                throw new InvalidOperationException($"Failed to start swipl process. Tried executable: {_swiplExecutable}", ex);
            }

            var stdout = proc.StandardOutput.ReadToEnd();
            var stderr = proc.StandardError.ReadToEnd();
            proc.WaitForExit();

            if (!string.IsNullOrWhiteSpace(stderr))
            {
                _logger.LogWarning("swipl stderr: {stderr}", stderr);
            }

            var outLine = stdout?.Split(new[] { '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(outLine))
            {
                throw new InvalidOperationException("Prolog did not return any output.");
            }

            var parts = outLine.Split('|');
            var seq = parts.Length > 0 ? parts[0] : string.Empty;
            var delay = parts.Length > 1 ? parts[1] : "0";

            if (!int.TryParse(delay, out var totalDelay))
            {
                totalDelay = 0;
            }

            return new ScheduleResponse
            {
                TotalDelay = totalDelay,
                OptimalSequence = PrologSequenceParser.Parse(seq)
            };
        }
        finally
        {
            try { if (File.Exists(tempFile)) File.Delete(tempFile); } catch { }
        }
    }

    private static void ValidateVessel(VesselData vessel)
    {
        if (string.IsNullOrWhiteSpace(vessel.Id))
        {
            throw new ArgumentException("Vessel id is required.");
        }
    }

    private static string ResolveScriptPath(string? configuredPath)
    {
        var fileName = string.IsNullOrWhiteSpace(configuredPath) ? "scheduler.pl" : configuredPath;

        // If absolute and exists, return immediately
        if (Path.IsPathRooted(fileName) && File.Exists(fileName))
        {
            return fileName;
        }

        // Candidate locations to search for the Prolog script
        var baseDir = AppContext.BaseDirectory;
        var candidates = new List<string>
        {
            Path.Combine(baseDir, fileName),
            Path.Combine(baseDir, "..", fileName),
            Path.Combine(baseDir, "..", "..", fileName),
            // Common build output where scheduler.pl might be copied when building the PrologConnector
            Path.Combine(baseDir, "..", "..", "..", "..", "PrologConnector", "bin", "Debug", "net9.0", Path.GetFileName(fileName)),
            // Source location in the repository
            Path.Combine(baseDir, "..", "..", "..", "..", "PrologConnector", "src", "Interop", Path.GetFileName(fileName)),
            // Relative to repository Backend folder
            Path.Combine(baseDir, "..", "..", "..", Path.GetFileName(fileName))
        };

        foreach (var c in candidates)
        {
            try
            {
                var full = Path.GetFullPath(c);
                if (File.Exists(full))
                {
                    return full;
                }
            }
            catch
            {
                // ignore invalid paths
            }
        }

        // If nothing found, return the default location (where it would be expected) to provide clear error messages later
        return Path.GetFullPath(Path.Combine(baseDir, fileName));
    }

    private static string ResolveSwiplExecutable(string? swiHome)
    {
        if (!string.IsNullOrWhiteSpace(swiHome))
        {
            try
            {
                var candidates = new[]
                {
                    Path.Combine(swiHome, "bin", "swipl.exe"),
                    Path.Combine(swiHome, "swipl.exe"),
                    Path.Combine(swiHome, "bin", "swipl"),
                    Path.Combine(swiHome, "swipl")
                };

                foreach (var c in candidates)
                {
                    if (File.Exists(c))
                    {
                        return c;
                    }
                }
            }
            catch
            {
                // ignore and fallback to PATH
            }
        }

        return "swipl"; // rely on PATH
    }
}
