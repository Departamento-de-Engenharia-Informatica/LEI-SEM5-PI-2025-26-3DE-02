using Domain.Staff;
using System;
using Xunit;

namespace Domain.Tests.Staff;

public class OperationalWindowTests
{
    [Fact]
    public void Constructor_WithEmptyDays_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new OperationalWindow(new System.Collections.Generic.List<DayOfWeek>(), new TimeSpan(9,0,0), new TimeSpan(17,0,0)));
    }

    [Fact]
    public void Constructor_WithStartAfterEnd_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => new OperationalWindow(new System.Collections.Generic.List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(18,0,0), new TimeSpan(9,0,0)));
    }
}
