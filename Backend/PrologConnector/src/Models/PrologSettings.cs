namespace PrologConnector.Models;

public class PrologSettings
{
    public string ScriptPath { get; set; } = "scheduler.pl";
    public string? SwiPrologHome { get; set; }
}
