using System;

namespace Backend.Domain.Staff
{
    public class StaffMemberCreated
    {
        public StaffMember StaffMember { get; }
        public DateTime OccurredAt { get; }
        public StaffMemberCreated(StaffMember staffMember)
        {
            StaffMember = staffMember;
            OccurredAt = DateTime.UtcNow;
        }
    }

    public class StaffMemberUpdated
    {
        public StaffMember StaffMember { get; }
        public DateTime OccurredAt { get; }
        public StaffMemberUpdated(StaffMember staffMember)
        {
            StaffMember = staffMember;
            OccurredAt = DateTime.UtcNow;
        }
    }

    public class StaffMemberDeactivated
    {
        public StaffMember StaffMember { get; }
        public DateTime OccurredAt { get; }
        public StaffMemberDeactivated(StaffMember staffMember)
        {
            StaffMember = staffMember;
            OccurredAt = DateTime.UtcNow;
        }
    }

    public class StaffMemberReactivated
    {
        public StaffMember StaffMember { get; }
        public DateTime OccurredAt { get; }
        public StaffMemberReactivated(StaffMember staffMember)
        {
            StaffMember = staffMember;
            OccurredAt = DateTime.UtcNow;
        }
    }
}
