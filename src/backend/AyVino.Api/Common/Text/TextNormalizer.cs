using System.Text;
using System.Text.RegularExpressions;

namespace AyVino.Api.Common.Text;

/// <summary>
/// Utilidades de normalización de texto para nombres de usuario, vinos y bodegas.
/// </summary>
public static partial class TextNormalizer
{
    /// <summary>
    /// Convierte el texto a Title Case estricto: primera letra de cada palabra en mayúscula
    /// y el resto en minúscula, colapsando espacios múltiples y recortando extremos.
    /// </summary>
    public static string ToTitleCase(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return string.Empty;

        var collapsed = CollapseSpacesRegex().Replace(raw.Trim(), " ");
        var sb = new StringBuilder(collapsed.Length);
        var startOfWord = true;

        foreach (var c in collapsed)
        {
            if (char.IsWhiteSpace(c))
            {
                sb.Append(' ');
                startOfWord = true;
            }
            else if (char.IsLetter(c))
            {
                sb.Append(startOfWord ? char.ToUpperInvariant(c) : char.ToLowerInvariant(c));
                startOfWord = false;
            }
            else if (char.IsDigit(c))
            {
                sb.Append(c);
                startOfWord = false;
            }
            else
            {
                sb.Append(c);
                startOfWord = true;
            }
        }

        return sb.ToString();
    }

    /// <summary>
    /// Normaliza a Title Case o devuelve null si el texto es nulo o solo espacios.
    /// </summary>
    public static string? ToTitleCaseOrNull(string? raw) =>
        string.IsNullOrWhiteSpace(raw) ? null : ToTitleCase(raw);

    [GeneratedRegex(@"\s+")]
    private static partial Regex CollapseSpacesRegex();
}
