using System.Net;
using System.Net.Http.Json;
using Application.Staff.Dtos;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace WebApi.Tests.Staff;

[Collection("Sequential")]
public class StaffMemberSystemNegativeTests : IClassFixture<StaffMemberSystemTestsFixture>
{
    private readonly HttpClient _client;

    public StaffMemberSystemNegativeTests(StaffMemberSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    [Fact]
    public async Task RegisterStaffMember_WithDuplicateId_Returns409()
    {
        var dto = new CreateStaffMemberDto(
            Id: "SM-NEG-001",
            ShortName: "Dup User",
            Email: "dup@example.com",
            Phone: "+351700000200",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8, 0, 0),
            EndHour: new TimeSpan(17, 0, 0)
        );

        var first = await _client.PostAsJsonAsync("/api/staffmember", dto);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var second = await _client.PostAsJsonAsync("/api/staffmember", dto);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task RegisterStaffMember_WithInvalidQualification_Returns400()
    {
        var dto = new CreateStaffMemberDto(
            Id: "SM-NEG-002",
            ShortName: "Invalid Qual",
            Email: "invalid.qual@example.com",
            Phone: "+351700000201",
            Qualifications: new List<string> { "NON_EXISTENT_QUAL" }, // not seeded
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Tuesday },
            StartHour: new TimeSpan(9, 0, 0),
            EndHour: new TimeSpan(18, 0, 0)
        );

        var response = await _client.PostAsJsonAsync("/api/staffmember", dto);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateStaffMember_NonExistent_Returns404()
    {
        var updateDto = new UpdateStaffMemberDto(
            ShortName: "Does Not Exist",
            Email: "no.exist@example.com",
            Phone: "+351700000202",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Friday },
            StartHour: new TimeSpan(7, 0, 0),
            EndHour: new TimeSpan(15, 0, 0)
        );

        var response = await _client.PutAsJsonAsync($"/api/staffmember/does-not-exist", updateDto);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task RegisterStaffMember_WithMalformedEmail_Returns400()
    {
        var dto = new CreateStaffMemberDto(
            Id: "SM-NEG-010",
            ShortName: "Bad Email",
            Email: "not-an-email",
            Phone: "+351700000210",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8, 0, 0),
            EndHour: new TimeSpan(17, 0, 0)
        );

        var response = await _client.PostAsJsonAsync("/api/staffmember", dto);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task RegisterStaffMember_DifferentNumericFormatIds_AreTreatedAsDistinct()
    {
        // The system does not normalize mecanographic numbers; "00123" and "123" are distinct strings
        var dto1 = new CreateStaffMemberDto(
            Id: "00123",
            ShortName: "Num Format A",
            Email: "a00123@example.com",
            Phone: "+351700000220",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8, 0, 0),
            EndHour: new TimeSpan(17, 0, 0)
        );

        var dto2 = new CreateStaffMemberDto(
            Id: "123",
            ShortName: "Num Format B",
            Email: "b123@example.com",
            Phone: "+351700000221",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8, 0, 0),
            EndHour: new TimeSpan(17, 0, 0)
        );

        var r1 = await _client.PostAsJsonAsync("/api/staffmember", dto1);
        Assert.Equal(HttpStatusCode.Created, r1.StatusCode);

        var r2 = await _client.PostAsJsonAsync("/api/staffmember", dto2);
        // Current behavior: no normalization, so creation succeeds (not a conflict)
        Assert.Equal(HttpStatusCode.Created, r2.StatusCode);
    }
}
