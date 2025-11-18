FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# copy full repository and restore SchedulingService
COPY . .
RUN dotnet restore "Backend/SchedulingService/SchedulingService.csproj"

# publish SchedulingService
RUN dotnet publish "Backend/SchedulingService/SchedulingService.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./
ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80
ENTRYPOINT ["dotnet", "SchedulingService.dll"]
