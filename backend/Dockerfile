# Stage 1: Build .NET 8 Web API
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files first for Docker layer caching
COPY SOMS.Domain/SOMS.Domain.csproj SOMS.Domain/
COPY SOMS.Application/SOMS.Application.csproj SOMS.Application/
COPY SOMS.Infrastructure/SOMS.Infrastructure.csproj SOMS.Infrastructure/
COPY SOMS.Api/SOMS.Api.csproj SOMS.Api/

RUN dotnet restore SOMS.Api/SOMS.Api.csproj

# Copy the rest of the backend source and publish
COPY SOMS.Domain/ SOMS.Domain/
COPY SOMS.Application/ SOMS.Application/
COPY SOMS.Infrastructure/ SOMS.Infrastructure/
COPY SOMS.Api/ SOMS.Api/

RUN dotnet publish SOMS.Api/SOMS.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: Runtime image
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .

# Render injects PORT (default 10000)
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 10000

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-10000} dotnet SOMS.Api.dll"]
