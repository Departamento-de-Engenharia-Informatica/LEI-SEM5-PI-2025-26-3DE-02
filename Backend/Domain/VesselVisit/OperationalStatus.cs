namespace Domain.VesselVisit;

/// <summary>
/// Represents the current operational state of a vessel at the port
/// </summary>
public enum OperationalStatus
{
    /// <summary>
    /// Vessel is waiting for operations to begin
    /// </summary>
    Waiting,
    
    /// <summary>
    /// Vessel is actively loading cargo
    /// </summary>
    Loading,
    
    /// <summary>
    /// Vessel is actively unloading cargo
    /// </summary>
    Unloading,
    
    /// <summary>
    /// All cargo operations have been completed
    /// </summary>
    Completed
}

