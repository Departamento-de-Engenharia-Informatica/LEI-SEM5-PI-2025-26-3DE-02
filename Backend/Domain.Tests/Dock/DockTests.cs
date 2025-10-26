using Domain.Dock;
using Domain.Vessel;

namespace Domain.Tests.Dock;

public class DockTests
{
    private static DockLocation DefaultLocation => new("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
    private static VesselDimensions DefaultVesselDimensions => new(10, 5, 2);
    // Draft must be < beam / 2, and beam < length
    private static VesselMeasurements SmallVesselMeasurements => new(100, 20, 9); // Fits in default dock (draft 9 < 20/2=10)
    private static VesselMeasurements LargeVesselMeasurements => new(200, 40, 19); // Too large for default dock
    
    private static VesselType CreateSmallVesselType(string name = "Small Vessel")
    {
        var vesselType = new VesselType(name, "A small vessel", 50, DefaultVesselDimensions, SmallVesselMeasurements);
        // Set Id using reflection to avoid NullReferenceException
        typeof(VesselType).GetProperty("Id")!.SetValue(vesselType, new VesselTypeId(1));
        return vesselType;
    }
    
    private static VesselType CreateLargeVesselType(string name = "Large Vessel")
    {
        var vesselType = new VesselType(name, "A large vessel", 50, DefaultVesselDimensions, LargeVesselMeasurements);
        typeof(VesselType).GetProperty("Id")!.SetValue(vesselType, new VesselTypeId(2));
        return vesselType;
    }

    [Fact]
    public void Should_Create_Dock_With_Valid_Data()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 100.0;
        const double depth = 20.0;
        const double maxDraft = 10.0;
        const int numberOfSTSCranes = 3;
        var allowedVesselTypes = new List<VesselType> { CreateSmallVesselType() };

        var dock = new Domain.Dock.Dock(name, location, length, depth, maxDraft, numberOfSTSCranes, allowedVesselTypes);

        Assert.Equal(name, dock.Name);
        Assert.Equal(location, dock.Location);
        Assert.Equal(length, dock.Length);
        Assert.Equal(depth, dock.Depth);
        Assert.Equal(maxDraft, dock.MaxDraft);
        Assert.Equal(numberOfSTSCranes, dock.NumberOfSTSCranes);
        Assert.Single(dock.AllowedVesselTypes);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Should_Throw_When_Name_Is_Invalid(string invalidName)
    {
        var location = DefaultLocation;
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(invalidName, location, 100, 20, 10, 3, allowedVesselTypes));
    }

    [Fact]
    public void Should_Throw_When_Location_Is_Null()
    {
        const string name = "Dock 1";
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, null!, 100, 20, 10, 3, allowedVesselTypes));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-100)]
    public void Should_Throw_When_Length_Is_NonPositive(double invalidLength)
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, invalidLength, 20, 10, 3, allowedVesselTypes));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-100)]
    public void Should_Throw_When_Depth_Is_NonPositive(double invalidDepth)
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, 100, invalidDepth, 10, 3, allowedVesselTypes));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-100)]
    public void Should_Throw_When_MaxDraft_Is_NonPositive(double invalidMaxDraft)
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, 100, 20, invalidMaxDraft, 3, allowedVesselTypes));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-5)]
    public void Should_Throw_When_NumberOfSTSCranes_Is_NonPositive(int invalidNumberOfCranes)
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        var allowedVesselTypes = new List<VesselType>();

        Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, 100, 20, 10, invalidNumberOfCranes, allowedVesselTypes));
    }

    [Fact]
    public void Should_Create_Dock_Without_Allowed_Vessel_Types()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;

        var dock = new Domain.Dock.Dock(name, location, 100, 20, 10, 3, new List<VesselType>());

        Assert.Empty(dock.AllowedVesselTypes);
    }

    [Fact]
    public void Should_Create_Dock_With_Null_Allowed_Vessel_Types()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;

        var dock = new Domain.Dock.Dock(name, location, 100, 20, 10, 3, null!);

        Assert.Empty(dock.AllowedVesselTypes);
    }

    [Fact]
    public void Should_Update_Dock_With_Valid_Data()
    {
        var dock = new Domain.Dock.Dock("Original", DefaultLocation, 100, 20, 10, 3, new List<VesselType>());
        
        var newLocation = new DockLocation("Terminal 2", "Berth B", 150.0, 250.0, 15.0);
        var newVesselTypes = new List<VesselType> { CreateSmallVesselType() };

        dock.Update("Updated", newLocation, 120, 25, 12, 5, newVesselTypes);

        Assert.Equal("Updated", dock.Name);
        Assert.Equal(newLocation, dock.Location);
        Assert.Equal(120, dock.Length);
        Assert.Equal(25, dock.Depth);
        Assert.Equal(12, dock.MaxDraft);
        Assert.Equal(5, dock.NumberOfSTSCranes);
        Assert.Single(dock.AllowedVesselTypes);
    }

    [Fact]
    public void Should_Throw_On_Update_When_Name_Is_Invalid()
    {
        var dock = new Domain.Dock.Dock("Valid", DefaultLocation, 100, 20, 10, 3, new List<VesselType>());

        Assert.Throws<ArgumentException>(() =>
            dock.Update("", DefaultLocation, 100, 20, 10, 3, new List<VesselType>()));
    }

    [Fact]
    public void Should_Throw_On_Update_When_Location_Is_Null()
    {
        var dock = new Domain.Dock.Dock("Valid", DefaultLocation, 100, 20, 10, 3, new List<VesselType>());

        Assert.Throws<ArgumentException>(() =>
            dock.Update("Valid", null!, 100, 20, 10, 3, new List<VesselType>()));
    }

    [Fact]
    public void Should_Accept_Compatible_Vessel_Types()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 200.0;  // Large enough for small vessel (50m)
        const double depth = 30.0;    // Large enough for small vessel beam (15m)
        const double maxDraft = 15.0; // Large enough for small vessel draft (8m)
        
        var compatibleVessel = CreateSmallVesselType();
        var allowedVesselTypes = new List<VesselType> { compatibleVessel };

        var dock = new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes);

        Assert.Single(dock.AllowedVesselTypes);
        Assert.Contains(compatibleVessel, dock.AllowedVesselTypes);
    }

    [Fact]
    public void Should_Throw_When_Vessel_Length_Exceeds_Dock_Length()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 150.0;  // Too small for large vessel (200m)
        const double depth = 50.0;    // Sufficient
        const double maxDraft = 20.0; // Sufficient
        
        var incompatibleVessel = CreateLargeVesselType();
        var allowedVesselTypes = new List<VesselType> { incompatibleVessel };

        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes));
        
        Assert.Contains("incompatible", exception.Message);
        Assert.Contains("length", exception.Message.ToLower());
    }

    [Fact]
    public void Should_Throw_When_Vessel_Beam_Exceeds_Dock_Depth()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 250.0;  // Sufficient
        const double depth = 30.0;    // Too small for large vessel beam (40m)
        const double maxDraft = 20.0; // Sufficient
        
        var incompatibleVessel = CreateLargeVesselType();
        var allowedVesselTypes = new List<VesselType> { incompatibleVessel };

        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes));
        
        Assert.Contains("incompatible", exception.Message);
        Assert.Contains("beam", exception.Message.ToLower());
    }

    [Fact]
    public void Should_Throw_When_Vessel_Draft_Exceeds_Dock_MaxDraft()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 250.0;  // Sufficient
        const double depth = 50.0;    // Sufficient
        const double maxDraft = 15.0;  // Too small for large vessel draft (19m)
        
        var incompatibleVessel = CreateLargeVesselType();
        var allowedVesselTypes = new List<VesselType> { incompatibleVessel };

        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes));
        
        Assert.Contains("incompatible", exception.Message);
        Assert.Contains("draft", exception.Message.ToLower());
    }

    [Fact]
    public void Should_Throw_When_Multiple_Vessels_Are_Incompatible()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 150.0;  // Too small
        const double depth = 30.0;    // Too small
        const double maxDraft = 15.0;  // Too small
        
        var largeVessel1 = CreateLargeVesselType("Large Vessel 1");
        var largeVessel2 = CreateLargeVesselType("Large Vessel 2");
        var allowedVesselTypes = new List<VesselType> { largeVessel1, largeVessel2 };

        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes));
        
        Assert.Contains("Large Vessel 1", exception.Message);
        Assert.Contains("Large Vessel 2", exception.Message);
    }

    [Fact]
    public void Should_Accept_Mix_Of_Compatible_And_Filter_Incompatible()
    {
        const string name = "Dock 1";
        var location = DefaultLocation;
        const double length = 100.0;
        const double depth = 20.0;
        const double maxDraft = 10.0;
        
        var smallVessel = CreateSmallVesselType();
        var largeVessel = CreateLargeVesselType();
        var allowedVesselTypes = new List<VesselType> { smallVessel, largeVessel };

        // Should throw because at least one vessel is incompatible
        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Dock.Dock(name, location, length, depth, maxDraft, 3, allowedVesselTypes));
        
        Assert.Contains("Large Vessel", exception.Message);
        Assert.DoesNotContain("Small Vessel", exception.Message);
    }

    [Fact]
    public void Should_Validate_Compatibility_On_Update()
    {
        // Create dock with compatible vessel
        var dock = new Domain.Dock.Dock("Dock", DefaultLocation, 200, 50, 20, 3, 
            new List<VesselType> { CreateSmallVesselType() });

        // Try to update with incompatible vessel
        var largeVessel = CreateLargeVesselType();
        var incompatibleVessels = new List<VesselType> { largeVessel };

        var exception = Assert.Throws<ArgumentException>(() =>
            dock.Update("Dock", DefaultLocation, 100, 20, 10, 3, incompatibleVessels));
        
        Assert.Contains("incompatible", exception.Message);
    }
}
