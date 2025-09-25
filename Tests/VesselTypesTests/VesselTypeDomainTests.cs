namespace Tests;

using Microsoft.VisualStudio.TestTools.UnitTesting;
using Backend.Domain.Vessels;
using System.ComponentModel.DataAnnotations;

[TestClass]
public sealed class VesselTypeDomainTests
{
    [TestMethod]
    public void VesselType_WithInValidName_ReturnsError()
    {
        // Arrange
        var invalidName = "";
        var description = "A valid description";
        var capacity = 100;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 3;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Name is required (Parameter 'name')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithInvalidDescription_ReturnsError()
    {
        // Arrange
        var invalidName = "A valid name";
        var description = "";
        var capacity = 100;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 3;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Description is required (Parameter 'description')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithInvalidCapacity_ReturnsError()
    {
        // Arrange
        var invalidName = "A valid name";
        var description = "A valid description";
        var capacity = 0;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 3;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Capacity must be positive (Parameter 'capacity')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithInvalidMaxNumberOfRows_ReturnsError()
    {
        // Arrange
        var invalidName = "A valid name";
        var description = "A valid description";
        var capacity = 100;
        var maxNumberOfRows = 0;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 3;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Max number of rows must be positive (Parameter 'maxNumberOfRows')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithInvalidMaxNumberOfBays_ReturnsError()
    {
        // Arrange
        var invalidName = "A valid name";
        var description = "A valid description";
        var capacity = 100;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 0;
        var maxNumberOfTiers = 3;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Max number of bays must be positive (Parameter 'maxNumberOfBays')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithInvalidMaxNumberOfTiers_ReturnsError()
    {
        // Arrange
        var invalidName = "A valid name";
        var description = "A valid description";
        var capacity = 100;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 0;

        // Act & Assert
        var exception = Assert.ThrowsException<ArgumentException>(() =>
            new VesselType(invalidName, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers));

        Assert.AreEqual("Max number of tiers must be positive (Parameter 'maxNumberOfTiers')", exception.Message);
    }

    [TestMethod]
    public void VesselType_WithValidParameters_CreatesInstance()
    {
        // Arrange
        var name = "A valid name";
        var description = "A valid description";
        var capacity = 100;
        var maxNumberOfRows = 10;
        var maxNumberOfBays = 5;
        var maxNumberOfTiers = 3;

        // Act
        var vesselType = new VesselType(name, description, capacity, maxNumberOfRows, maxNumberOfBays, maxNumberOfTiers);

        // Assert
        Assert.AreEqual(name, vesselType.Name);
        Assert.AreEqual(description, vesselType.Description);
        Assert.AreEqual(capacity, vesselType.Capacity);
        Assert.AreEqual(maxNumberOfRows, vesselType.MaxNumberOfRows);
        Assert.AreEqual(maxNumberOfBays, vesselType.MaxNumberOfBays);
        Assert.AreEqual(maxNumberOfTiers, vesselType.MaxNumberOfTiers);
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidName_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "",
            Description = "A valid description",
            Capacity = 100,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 3
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Name is required"));
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidDescription_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "A valid name",
            Description = "",
            Capacity = 100,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 3
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Description is required"));
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidCapacity_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "A valid name",
            Description = "A valid description",
            Capacity = 0,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 3
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Capacity must be a positive number"));
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidMaxNumberOfRows_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "A valid name",
            Description = "A valid description",
            Capacity = 100,
            MaxNumberOfRows = 0,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 3
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of rows must be a positive number"));
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidMaxNumberOfBays_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "A valid name",
            Description = "A valid description",
            Capacity = 100,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 0,
            MaxNumberOfTiers = 3
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of bays must be a positive number"));
    }

    [TestMethod]
    public void CreatingVesselTypeDTO_InvalidMaxNumberOfTiers_ReturnsError()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "A valid name",
            Description = "A valid description",
            Capacity = 100,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 0
        };

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of tiers must be a positive number"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidName_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("", "A valid description", 100, 10, 5, 3);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Name is required"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidDescription_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("A valid name", "", 100, 10, 5, 3);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Description is required"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidCapacity_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("A valid name", "A valid description", 0, 10, 5, 3);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Capacity must be a positive number"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidMaxNumberOfRows_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("A valid name", "A valid description", 100, 0, 5, 3);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of rows must be a positive number"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidMaxNumberOfBays_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("A valid name", "A valid description", 100, 10, 0, 3);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of bays must be a positive number"));
    }

    [TestMethod]
    public void VesselTypeDTO_InvalidMaxNumberOfTiers_ReturnsError()
    {
        // Arrange
        var dto = new VesselTypeDTO("A valid name", "A valid description", 100, 10, 5, 0);

        // Act
        var validationResults = new List<ValidationResult>();
        var validationContext = new ValidationContext(dto);

        var isValid = Validator.TryValidateObject(dto, validationContext, validationResults, true);

        // Assert
        Assert.IsFalse(isValid);
        Assert.IsTrue(validationResults.Any(vr => vr.ErrorMessage == "Max number of tiers must be a positive number"));
    }
    
    
}

