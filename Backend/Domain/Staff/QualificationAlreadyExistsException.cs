using System;

namespace Backend.Domain.Staff
{
    public class QualificationAlreadyExistsException : Exception
    {
        public QualificationAlreadyExistsException(string code)
            : base($"Qualification with code '{code}' already exists.") { }
    }
}
