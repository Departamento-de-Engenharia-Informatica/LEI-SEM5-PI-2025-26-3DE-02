FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build

# Use repository root as build context; copy everything into /src
WORKDIR /src
COPY ./ ./

# Switch to the SchedulingService project folder so dotnet commands find the .csproj and project references
WORKDIR /src/Backend/SchedulingService

# restore and publish from the project folder
RUN dotnet restore "SchedulingService.csproj"
RUN dotnet publish "SchedulingService.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./

ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80

ENTRYPOINT ["dotnet", "SchedulingService.dll"]
