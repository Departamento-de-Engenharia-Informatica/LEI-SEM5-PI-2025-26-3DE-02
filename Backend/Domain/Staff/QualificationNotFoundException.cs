using System;

namespace Backend.Domain.Staff
{
    public class QualificationNotFoundException : Exception
    {
        public QualificationNotFoundException(Guid id)
            : base($"Qualification with id '{id}' not found.") { }
        public QualificationNotFoundException(string code)
            : base($"Qualification with code '{code}' not found.") { }
    }
}
