using System;
using System.Collections.Generic;

namespace Backend.Domain.Staff
{
    public enum StaffStatus
    {
        AVAILABLE,
        UNAVAILABLE,
        INACTIVE
    }

    public class StaffMember
    {
    public string? Id { get; set; } // Mecanographic number
    public string? ShortName { get; set; }
    public Email? Email { get; set; }
    public Phone? Phone { get; set; }
    public List<string>? Qualifications { get; set; } // List of QualificationIds
    public OperationalWindow? OperationalWindow { get; set; }
        public StaffStatus Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        // Audit trail for status changes
    public List<StatusChangeHistory>? StatusChangeHistory { get; set; }

        // Parameterless constructor for EF Core
        public StaffMember() { }

        public StaffMember(string id, string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentException("Id is required");
            if (string.IsNullOrWhiteSpace(shortName)) throw new ArgumentException("ShortName is required");

            Id = id;
            ShortName = shortName;
            Email = email ?? throw new ArgumentNullException(nameof(email));
            Phone = phone ?? throw new ArgumentNullException(nameof(phone));
            Qualifications = new List<string>(qualifications ?? new List<string>());
            OperationalWindow = operationalWindow ?? throw new ArgumentNullException(nameof(operationalWindow));
            Status = StaffStatus.AVAILABLE;
            CreatedAt = DateTime.UtcNow;
            UpdatedAt = DateTime.UtcNow;
            StatusChangeHistory = new List<StatusChangeHistory> { new StatusChangeHistory(Status, CreatedAt) };
        }

        public void Update(string shortName, Email email, Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        {
            ShortName = shortName;
            Email = email;
            Phone = phone;
            Qualifications = new List<string>(qualifications);
            OperationalWindow = operationalWindow;
            UpdatedAt = DateTime.UtcNow;
        }

        public void Deactivate()
        {
            if (Status != StaffStatus.INACTIVE)
            {
                Status = StaffStatus.INACTIVE;
                UpdatedAt = DateTime.UtcNow;
                if (StatusChangeHistory != null)
                    StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
            }
        }

        public void Reactivate()
        {
            if (Status == StaffStatus.INACTIVE)
            {
                Status = StaffStatus.AVAILABLE;
                UpdatedAt = DateTime.UtcNow;
                if (StatusChangeHistory != null)
                    StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
            }
        }
    }

    public class StatusChangeHistory
    {
        public StaffStatus Status { get; set; }
        public DateTime ChangedAt { get; set; }
        public StatusChangeHistory(StaffStatus status, DateTime changedAt)
        {
            Status = status;
            ChangedAt = changedAt;
        }
    }
}
