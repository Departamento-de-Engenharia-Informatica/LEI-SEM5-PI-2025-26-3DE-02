FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# copy repo (use repository root as build context) and restore WebApi
COPY . .
RUN dotnet restore "Backend/WebApi/WebApi.csproj"

# publish WebApi
RUN dotnet publish "Backend/WebApi/WebApi.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./
ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80
ENTRYPOINT ["dotnet", "WebApi.dll"]
