FROM mcr.microsoft.com/dotnet/sdk:7.0 AS build
WORKDIR /src

# copy csproj and restore
COPY ["SchedulingService.csproj", "./"]
RUN dotnet restore "./SchedulingService.csproj"

# copy everything else and publish
COPY . .
RUN dotnet publish "SchedulingService.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:7.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./
ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80
ENTRYPOINT ["dotnet", "SchedulingService.dll"]
