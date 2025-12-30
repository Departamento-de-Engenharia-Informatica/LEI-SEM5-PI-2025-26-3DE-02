using Domain.Dock;

namespace Domain.Tests.Dock;

public class DockLocationTests
{
    [Fact]
    public void Should_Create_DockLocation_With_Valid_Data()
    {
        const string terminal = "Terminal 1";
        const string berth = "Berth A";
        const double x = 100.0;
        const double y = 200.0;
        const double z = 10.0;

        var location = new DockLocation(terminal, berth, x, y, z);

        Assert.Equal(terminal, location.Terminal);
        Assert.Equal(berth, location.Berth);
        Assert.Equal(x, location.X);
        Assert.Equal(y, location.Y);
        Assert.Equal(z, location.Z);
    }

    [Theory]
    [InlineData("Terminal A", "Berth 1", 0, 0, 0)]
    [InlineData("Terminal B", "Berth 2", -50.5, 100.3, 25.7)]
    [InlineData("T", "B", 999.99, -999.99, 0.01)]
    public void Should_Create_DockLocation_With_Various_Valid_Coordinates(
        string terminal, string berth, double x, double y, double z)
    {
        var location = new DockLocation(terminal, berth, x, y, z);

        Assert.Equal(terminal, location.Terminal);
        Assert.Equal(berth, location.Berth);
        Assert.Equal(x, location.X);
        Assert.Equal(y, location.Y);
        Assert.Equal(z, location.Z);
    }

    [Fact]
    public void Should_Be_Equal_When_All_Properties_Match()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);

        Assert.Equal(location1, location2);
        Assert.True(location1 == location2);
        Assert.False(location1 != location2);
    }

    [Fact]
    public void Should_Not_Be_Equal_When_Terminal_Differs()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 2", "Berth A", 100.0, 200.0, 10.0);

        Assert.NotEqual(location1, location2);
        Assert.False(location1 == location2);
        Assert.True(location1 != location2);
    }

    [Fact]
    public void Should_Not_Be_Equal_When_Berth_Differs()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth B", 100.0, 200.0, 10.0);

        Assert.NotEqual(location1, location2);
    }

    [Fact]
    public void Should_Not_Be_Equal_When_X_Differs()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth A", 101.0, 200.0, 10.0);

        Assert.NotEqual(location1, location2);
    }

    [Fact]
    public void Should_Not_Be_Equal_When_Y_Differs()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth A", 100.0, 201.0, 10.0);

        Assert.NotEqual(location1, location2);
    }

    [Fact]
    public void Should_Not_Be_Equal_When_Z_Differs()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 11.0);

        Assert.NotEqual(location1, location2);
    }

    [Fact]
    public void Should_Have_Same_HashCode_When_Equal()
    {
        var location1 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);
        var location2 = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);

        Assert.Equal(location1.GetHashCode(), location2.GetHashCode());
    }

    [Fact]
    public void Should_Support_Deconstruction()
    {
        var location = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);

        var (terminal, berth, x, y, z, rotation) = location;

        Assert.Equal("Terminal 1", terminal);
        Assert.Equal("Berth A", berth);
        Assert.Equal(100.0, x);
        Assert.Equal(200.0, y);
        Assert.Equal(10.0, z);
        Assert.Equal(0.0, rotation);
    }

    [Fact]
    public void Should_Support_With_Expression_For_Immutability()
    {
        var location = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);

        var newLocation = location with { Terminal = "Terminal 2" };

        Assert.Equal("Terminal 1", location.Terminal);
        Assert.Equal("Terminal 2", newLocation.Terminal);
        Assert.Equal("Berth A", newLocation.Berth);
        Assert.Equal(100.0, newLocation.X);
    }

    [Fact]
    public void Should_Display_Readable_ToString()
    {
        var location = new DockLocation("Terminal 1", "Berth A", 100.0, 200.0, 10.0);

        var result = location.ToString();

        Assert.Contains("Terminal 1", result);
        Assert.Contains("Berth A", result);
        Assert.Contains("100", result);
        Assert.Contains("200", result);
        Assert.Contains("10", result);
    }
}
