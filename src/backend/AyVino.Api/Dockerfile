# Etapa 1: Compilación
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copiamos el .csproj primero para aprovechar la caché de Docker
COPY AyVino.Api.csproj ./
RUN dotnet restore

# Copiamos el resto del código y publicamos en Release
COPY . ./
RUN dotnet publish -c Release -o /app/publish --no-restore

# Etapa 2: Ejecución (imagen liviana sin el SDK)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

COPY --from=build /app/publish .

# Ejecutar como usuario sin privilegios (incluido en las imágenes oficiales de .NET)
USER $APP_UID

ENTRYPOINT ["dotnet", "AyVino.Api.dll"]
