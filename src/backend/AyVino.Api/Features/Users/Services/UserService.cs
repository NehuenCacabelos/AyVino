using System.Text.RegularExpressions;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Models;
using AyVino.Api.Common.Security.Hashing;
using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Text;
using AyVino.Api.Features.Users.DTOs;
using AyVino.Api.Features.Users.Enums;
using AyVino.Api.Features.Users.Repositories;

namespace AyVino.Api.Features.Users.Services;

public partial class UserService(IUserRepository userRepository, IPasswordHasher passwordHasher) : IUserService
{
    private static readonly HashSet<string> AllowedRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        AppRoles.Admin,
        AppRoles.Winery,
        AppRoles.User
    };

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex EmailRegex();

    public async Task<UserResponseDto> RegisterAsync(CreateUserRequestDto dto, CancellationToken ct = default)
    {
        ValidateCreateUserRequest(dto);

        var normalizedEmail = dto.Email.Trim().ToLowerInvariant();
        var normalizedUsername = TextNormalizer.ToTitleCase(dto.Username);
        dto = dto with { Username = normalizedUsername };

        if (await userRepository.ExistsByEmailAsync(normalizedEmail, ct))
        {
            throw new ConflictException($"El correo electrónico '{dto.Email}' ya se encuentra registrado.");
        }

        if (await userRepository.ExistsByUsernameAsync(normalizedUsername, ct))
        {
            if (string.Equals(dto.Role, AppRoles.Winery, StringComparison.OrdinalIgnoreCase))
            {
                var suffix = 2;
                var candidate = $"{normalizedUsername} {suffix}";
                while (await userRepository.ExistsByUsernameAsync(candidate, ct))
                {
                    suffix++;
                    candidate = $"{normalizedUsername} {suffix}";
                }
                normalizedUsername = candidate;
                dto = dto with { Username = normalizedUsername };
            }
            else
            {
                throw new ConflictException($"El nombre de usuario '{dto.Username}' ya está en uso.");
            }
        }

        var userEntity = dto.ToEntity();
        var passwordHash = passwordHasher.HashPassword(dto.Password);
        
        // El id inicial es 0, el repositorio asignará el Id generado dentro de la transacción
        var credentialEntity = dto.ToCredentialEntity(0, passwordHash);

        var generatedId = await userRepository.CreateUserWithCredentialsAsync(userEntity, credentialEntity, ct);
        var createdUser = userEntity with { Id = generatedId };

        return createdUser.ToResponseDto();
    }

    public async Task<UserResponseDto> GetByIdAsync(int id, CancellationToken ct = default)
    {
        if (id <= 0)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }

        var user = await userRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Usuario con ID {id} no encontrado.");

        return user.ToResponseDto();
    }

    public async Task<UserResponseDto> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            throw new NotFoundException($"Usuario con email '{email}' no encontrado.");
        }

        var user = await userRepository.GetByEmailAsync(email.Trim(), ct)
            ?? throw new NotFoundException($"Usuario con email '{email}' no encontrado.");

        return user.ToResponseDto();
    }

    public async Task<PublicUserProfileDto> GetPublicProfileByUsernameAsync(string username, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(username))
        {
            throw new NotFoundException($"Usuario con username '{username}' no encontrado.");
        }

        var profile = await userRepository.GetPublicProfileByUsernameAsync(username.Trim(), ct);
        return profile ?? throw new NotFoundException($"Usuario con username '{username}' no encontrado.");
    }

    public async Task<IEnumerable<UserResponseDto>> GetAllAsync(int pageNumber, int pageSize, CancellationToken ct = default)
    {
        ValidatePagination(pageNumber, pageSize);
        var users = await userRepository.GetAllAsync(pageNumber, pageSize, ct);
        return users.ToResponseDtoList();
    }

    public Task<PagedResult<UserResponseDto>> GetAllPagedAsync(int pageNumber, int pageSize, CancellationToken ct = default) =>
        GetAllPagedAsync(pageNumber, pageSize, null, null, null, ct);

    public async Task<PagedResult<UserResponseDto>> GetAllPagedAsync(
        int pageNumber,
        int pageSize,
        string? search,
        string? role,
        string? status,
        CancellationToken ct = default)
    {
        ValidatePagination(pageNumber, pageSize);

        var normalizedSearch = string.IsNullOrWhiteSpace(search) ? null : search.Trim();

        string? canonicalRole = null;
        if (!string.IsNullOrWhiteSpace(role))
        {
            if (!Enum.TryParse<UserRoleFilter>(role.Trim(), ignoreCase: true, out var parsedRole) || !Enum.IsDefined(parsedRole))
                throw new ValidationException($"Rol inválido: '{role}'. Valores permitidos: Admin, Winery, User.");

            canonicalRole = parsedRole.ToString();
        }

        bool? isActive = null;
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!Enum.TryParse<UserStatusFilter>(status.Trim(), ignoreCase: true, out var parsedStatus) || !Enum.IsDefined(parsedStatus))
                throw new ValidationException($"Estado de usuario inválido: '{status}'. Valores permitidos: Active, Blocked.");

            isActive = parsedStatus == UserStatusFilter.Active;
        }

        var hasFilters = normalizedSearch is not null || canonicalRole is not null || isActive.HasValue;
        var users = hasFilters
            ? await userRepository.GetAllAsync(pageNumber, pageSize, normalizedSearch, canonicalRole, isActive, ct)
            : await userRepository.GetAllAsync(pageNumber, pageSize, ct);
        var totalCount = hasFilters
            ? await userRepository.CountAsync(normalizedSearch, canonicalRole, isActive, ct)
            : await userRepository.CountAsync(ct);

        return new PagedResult<UserResponseDto>(users.ToResponseDtoList(), totalCount);
    }

    public async Task<UserResponseDto> UpdateProfileAsync(int id, UpdateUserProfileRequestDto dto, CancellationToken ct = default)
    {
        if (id <= 0)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }

        if (dto is null || string.IsNullOrWhiteSpace(dto.Username))
        {
            throw new ValidationException("El nombre de usuario no puede estar vacío.");
        }

        var existingUser = await userRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Usuario con ID {id} no encontrado.");

        var normalizedUsername = TextNormalizer.ToTitleCase(dto.Username);
        if (!existingUser.Username.Equals(normalizedUsername, StringComparison.OrdinalIgnoreCase)
            && await userRepository.ExistsByUsernameAsync(normalizedUsername, ct))
        {
            throw new ConflictException($"El nombre de usuario '{dto.Username}' ya está en uso.");
        }

        var updated = await userRepository.UpdateProfileAsync(
            id,
            normalizedUsername,
            dto.Bio?.Trim(),
            ct);

        if (!updated)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }

        var updatedUser = existingUser with
        {
            Username = normalizedUsername,
            Bio = dto.Bio?.Trim()
        };

        return updatedUser.ToResponseDto();
    }

    public async Task ChangeStatusAsync(int id, bool isActive, CancellationToken ct = default)
    {
        if (id <= 0)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }

        var exists = await userRepository.GetByIdAsync(id, ct)
            ?? throw new NotFoundException($"Usuario con ID {id} no encontrado.");

        var updated = await userRepository.SetIsActiveAsync(id, isActive, ct);
        if (!updated)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }
    }

    public async Task ChangeRoleAsync(int actorId, int targetId, string role, CancellationToken ct = default)
    {
        if (targetId <= 0)
        {
            throw new NotFoundException($"Usuario con ID {targetId} no encontrado.");
        }

        var targetUser = await userRepository.GetByIdAsync(targetId, ct)
            ?? throw new NotFoundException($"Usuario con ID {targetId} no encontrado.");

        string canonicalRole;
        if (string.Equals(role, AppRoles.Admin, StringComparison.OrdinalIgnoreCase))
        {
            canonicalRole = AppRoles.Admin;
        }
        else if (string.Equals(role, AppRoles.User, StringComparison.OrdinalIgnoreCase))
        {
            canonicalRole = AppRoles.User;
        }
        else
        {
            throw new ValidationException($"Rol inválido: '{role}'. Valores permitidos: Admin, User.");
        }

        if (targetId == actorId)
        {
            throw new ForbiddenException("No se puede modificar el rol de la propia cuenta.");
        }

        if (string.Equals(targetUser.Role, AppRoles.Winery, StringComparison.OrdinalIgnoreCase))
        {
            throw new ConflictException("El rol Winery se asigna al registrar una bodega y no puede modificarse manualmente.");
        }

        if (string.Equals(targetUser.Role, canonicalRole, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var updated = await userRepository.SetRoleAsync(targetId, canonicalRole, ct);
        if (!updated)
        {
            throw new NotFoundException($"Usuario con ID {targetId} no encontrado.");
        }
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        if (id <= 0)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }

        var deleted = await userRepository.DeleteAsync(id, ct);
        if (!deleted)
        {
            throw new NotFoundException($"Usuario con ID {id} no encontrado.");
        }
    }

    private static void ValidateCreateUserRequest(CreateUserRequestDto dto)
    {
        if (dto is null)
        {
            throw new ValidationException("El cuerpo de la solicitud no puede ser nulo.");
        }

        if (string.IsNullOrWhiteSpace(dto.Username))
        {
            throw new ValidationException("El nombre de usuario es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(dto.Email))
        {
            throw new ValidationException("El correo electrónico es obligatorio.");
        }

        if (!EmailRegex().IsMatch(dto.Email.Trim()))
        {
            throw new ValidationException("El formato del correo electrónico no es válido.");
        }

        if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 8)
        {
            throw new ValidationException("La contraseña debe tener al menos 8 caracteres.");
        }

        var role = string.IsNullOrWhiteSpace(dto.Role) ? "User" : dto.Role.Trim();
        if (!AllowedRoles.Contains(role))
        {
            throw new ValidationException($"El rol '{dto.Role}' no es válido. Roles permitidos: Admin, Winery, User.");
        }
    }

    private static void ValidatePagination(int pageNumber, int pageSize)
    {
        if (pageNumber <= 0)
            throw new ValidationException("pageNumber debe ser mayor a 0.");
        if (pageSize is < 1 or > 100)
            throw new ValidationException("pageSize debe estar entre 1 y 100.");
    }
}
