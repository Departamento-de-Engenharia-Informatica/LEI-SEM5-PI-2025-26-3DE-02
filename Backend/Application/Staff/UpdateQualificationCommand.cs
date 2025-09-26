using System;

namespace Backend.Application.Staff
{
    public class UpdateQualificationCommand
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = null!;
        public string Name { get; set; } = null!;
    }
}
