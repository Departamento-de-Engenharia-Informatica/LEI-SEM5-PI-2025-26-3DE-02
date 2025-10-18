using Domain.Shared;

namespace Domain.VesselVisit;

public class CargoManifest : Entity<CargoManifestId>
{
    public ManifestType ManifestType { get; private set; }
    
    private readonly List<Container> _containers = new();
    public IReadOnlyCollection<Container> Containers => _containers.AsReadOnly();
    
    public VesselVisitId? VesselVisitId { get; private set; }
    
    private CargoManifest() { }

    public CargoManifest(ManifestType manifestType)
    {
        ManifestType = manifestType;
    }

    public void AddContainer(Container container)
    {
        if (container == null)
            throw new ArgumentNullException(nameof(container));
        
        if (_containers.Any(c => c.ContainerID.Equals(container.ContainerID)))
            throw new InvalidOperationException($"Container with ID {container.ContainerID} already exists in this manifest.");

        _containers.Add(container);
    }

    public void AddContainers(IEnumerable<Container> containers)
    {
        foreach (var container in containers)
        {
            AddContainer(container);
        }
    }

    public bool HasHazardousCargo()
    {
        return _containers.Any(c => c.IsHazardous());
    }

    public int GetContainerCount()
    {
        return _containers.Count;
    }

    public void RemoveContainer(ContainerID containerId)
    {
        var container = _containers.FirstOrDefault(c => c.ContainerID.Equals(containerId));
        if (container != null)
        {
            _containers.Remove(container);
        }
    }
}
