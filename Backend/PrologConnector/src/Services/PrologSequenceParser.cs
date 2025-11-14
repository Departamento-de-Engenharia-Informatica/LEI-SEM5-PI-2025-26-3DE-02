using System.Text.RegularExpressions;
using PrologConnector.Models;

namespace PrologConnector.Services;

public static partial class PrologSequenceParser
{
    private static readonly Regex TripletRegex = TripletPattern();

    public static List<ScheduledVessel> Parse(string? prologList)
    {
        if (string.IsNullOrWhiteSpace(prologList))
        {
            return new List<ScheduledVessel>();
        }

        var matches = TripletRegex.Matches(prologList);
        var vessels = new List<ScheduledVessel>(matches.Count);

        foreach (Match match in matches)
        {
            vessels.Add(new ScheduledVessel
            {
                VesselId = match.Groups[1].Value.Trim('\'', '"'),
                OperationStartTime = int.Parse(match.Groups[2].Value),
                OperationEndTime = int.Parse(match.Groups[3].Value)
            });
        }

        return vessels;
    }

    [GeneratedRegex("\\(([^,]+),(\\d+),(\\d+)\\)")]
    private static partial Regex TripletPattern();
}
