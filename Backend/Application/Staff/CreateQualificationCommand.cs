using System;

namespace Backend.Application.Staff
{
    public class CreateQualificationCommand
    {
        public string Code { get; set; } = null!;
        public string Name { get; set; } = null!;
    }
}
