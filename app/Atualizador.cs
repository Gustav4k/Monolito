using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;

/// <summary>Procura versões novas nas releases do GitHub e troca o próprio .exe.</summary>
static class Atualizador
{
    const string Releases = "https://github.com/Gustav4k/Monolito/releases/";
    public static readonly Version Atual = new(Assembly.GetExecutingAssembly().GetName().Version!.ToString(3));
    static readonly HttpClient http = new() { Timeout = TimeSpan.FromSeconds(30) };
    static readonly string exe = Environment.ProcessPath!, antigo = exe + ".antigo", novo = exe + ".novo";

    static Version? versao;
    static string sha256 = "";

    /// <summary>Devolve os dados da versão nova, ou null se não houver ou se o GitHub não responder.</summary>
    public static async Task<JsonElement?> Procurar()
    {
        try
        {
            using var d = JsonDocument.Parse(await http.GetStringAsync(Releases + "latest/download/atualizacao.json"));
            var r = d.RootElement;
            if (!Version.TryParse(r.GetProperty("versao").GetString(), out var v) || v <= Atual) return null;
            (versao, sha256) = (v, r.GetProperty("sha256").GetString() ?? "");
            return r.Clone();
        }
        // Sem internet ou sem release: o app segue normal e tenta de novo na próxima verificação.
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or KeyNotFoundException or InvalidOperationException) { return null; }
    }

    /// <summary>Baixa, confere e coloca a versão nova no lugar desta. Se algo falhar, o .exe atual continua valendo.</summary>
    public static async Task Instalar(Action<int> progresso)
    {
        if (versao == null) throw new InvalidOperationException("Nenhuma versão nova encontrada.");
        try
        {
            using (var r = await http.GetAsync($"{Releases}download/v{versao}/Monolito.exe", HttpCompletionOption.ResponseHeadersRead))
            {
                r.EnsureSuccessStatusCode();
                await using var de = await r.Content.ReadAsStreamAsync();
                await using var para = File.Create(novo);
                var total = r.Content.Headers.ContentLength ?? 0;
                var bloco = new byte[1 << 17];
                var ultimo = -1;
                while (true)
                {
                    using var parado = new CancellationTokenSource(TimeSpan.FromSeconds(30));
                    var n = await de.ReadAsync(bloco, parado.Token);
                    if (n == 0) break;
                    await para.WriteAsync(bloco.AsMemory(0, n));
                    var pct = total > 0 ? (int)(para.Length * 100 / total) : 0;
                    if (pct != ultimo) progresso(ultimo = pct);
                }
            }
            await using (var f = File.OpenRead(novo))
                if (!Convert.ToHexString(await SHA256.HashDataAsync(f)).Equals(sha256, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("O arquivo baixado chegou incompleto ou alterado.");
            // O Windows não deixa apagar um .exe aberto, mas deixa renomear.
            File.Move(exe, antigo, true);
            try { File.Move(novo, exe); } catch { File.Move(antigo, exe); throw; }
        }
        catch { try { File.Delete(novo); } catch (IOException) { } throw; }
    }

    public static string Explicar(Exception e) => e switch
    {
        OperationCanceledException => "O download parou de responder.",
        HttpRequestException or HttpIOException => "A conexão com o GitHub falhou.",
        UnauthorizedAccessException => "O Windows não deixou gravar na pasta do Monolito.",
        _ => e.Message
    };

    /// <summary>Apaga a versão anterior, que pode levar um instante para fechar.</summary>
    public static async Task Limpar()
    {
        for (var i = 0; i < 20 && File.Exists(antigo); i++)
            try { File.Delete(antigo); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { await Task.Delay(500); }
    }
}
