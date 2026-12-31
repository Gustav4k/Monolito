using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        var janela = new Janela();
        Application.Run(janela);
        // Só depois de fechar: a versão nova usa a mesma pasta de dados.
        if (janela.Reabrir) Process.Start(new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = true });
    }
}

class Janela : Form
{
    const string Origem = "https://monolito.local/";
    readonly WebView2 web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };
    readonly ConcurrentDictionary<int, CancellationTokenSource> pedidos = new();
    readonly System.Windows.Forms.Timer relogio = new() { Interval = 60 * 1000 };
    bool procurar = true;
    public bool Reabrir { get; private set; }
    static bool ingles = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "pt";
    public static string Tr(string pt, string en) => ingles ? en : pt;

    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int v, int size);

    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr depois, int x, int y, int w, int a, uint opcoes);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] static extern int GetSystemMetricsForDpi(int i, uint dpi);

    public Janela()
    {
        Text = "Monolito";
        BackColor = Color.FromArgb(11, 11, 11);
        Padding = new Padding(0, BordaDeCima, 0, 0);
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(1440, 860);
        MinimumSize = new Size(980, 640);
        StartPosition = FormStartPosition.CenterScreen;
        Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!);
        Controls.Add(web);
        Load += async (_, _) =>
        {
            BarraEscura(true);
            try { await Iniciar(); }
            catch (Exception e)
            {
                MessageBox.Show(Tr("Não foi possível abrir a interface. O Monolito usa o Microsoft Edge WebView2, que já vem no Windows 11.", "Couldn't open the interface. Monolito uses Microsoft Edge WebView2, which comes with Windows 11.") + "\n\n" + e.Message, "Monolito");
                Close();
            }
        };
        relogio.Tick += (_, _) => ProcurarVersao(false);
        FormClosing += (_, _) => { foreach (var p in pedidos.Values) p.Cancel(); };
    }

    void BarraEscura(bool sim)
    {
        int v = sim ? 1 : 0; DwmSetWindowAttribute(Handle, 20, ref v, 4);
        BackColor = sim ? Color.FromArgb(11, 11, 11) : Color.FromArgb(245, 245, 245);
    }

    // A barra de título é desenhada na página. O Windows continua dono das bordas, da sombra e do encaixe nos cantos.
    const int BordaDeCima = 4;
    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        SetWindowPos(Handle, 0, 0, 0, 0, 0, 0x37); // recalcula a moldura sem mover nem redimensionar
    }
    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x83 && m.WParam != 0) // WM_NCCALCSIZE
        {
            var topo = Marshal.ReadInt32(m.LParam, 4);
            base.WndProc(ref m);
            // Maximizada, a janela passa da tela pela espessura da moldura.
            var dpi = (uint)DeviceDpi;
            Marshal.WriteInt32(m.LParam, 4, topo + (IsZoomed(Handle) ? GetSystemMetricsForDpi(33, dpi) + GetSystemMetricsForDpi(92, dpi) : 0));
            return;
        }
        base.WndProc(ref m);
        // WM_NCHITTEST: a faixa acima da página redimensiona por cima.
        if (m.Msg == 0x84 && m.Result == 1 && !IsZoomed(Handle) && (short)(m.LParam >> 16) < Top + BordaDeCima * 2) m.Result = 12;
    }
    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        var maximizada = WindowState == FormWindowState.Maximized;
        Padding = new Padding(0, maximizada ? 0 : BordaDeCima, 0, 0);
        if (web.CoreWebView2 != null) Responder(new { tipo = "janela", maximizada });
    }

    async Task Iniciar()
    {
        var dados = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Monolito");
        await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, dados));
        var c = web.CoreWebView2;
        c.Settings.AreDefaultContextMenusEnabled = false;
        c.Settings.IsStatusBarEnabled = false;
        c.Settings.IsZoomControlEnabled = false;
        c.Settings.AreDevToolsEnabled = false;
        c.Settings.IsNonClientRegionSupportEnabled = true;
        c.AddWebResourceRequestedFilter(Origem + "*", CoreWebView2WebResourceContext.All);
        c.WebResourceRequested += (_, e) =>
        {
            var nome = new Uri(e.Request.Uri).AbsolutePath.TrimStart('/');
            var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(nome == "" ? "index.html" : nome);
            var tipo = Path.GetExtension(nome) switch { ".js" => "text/javascript", ".css" => "text/css", ".glb" => "model/gltf-binary", ".woff2" => "font/woff2", _ => "text/html" };
            e.Response = s == null ? c.Environment.CreateWebResourceResponse(null, 404, "Not Found", "")
                : c.Environment.CreateWebResourceResponse(s, 200, "OK", $"Content-Type: {tipo}; charset=utf-8");
        };
        // A janela só exibe a própria interface; links https abrem no navegador do usuário.
        c.NavigationStarting += (_, e) => { if (!e.Uri.StartsWith(Origem)) e.Cancel = true; };
        c.NewWindowRequested += (_, e) =>
        {
            e.Handled = true;
            if (e.Uri.StartsWith("https://")) Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true });
        };
        c.WebMessageReceived += (_, e) => Receber(JsonDocument.Parse(e.WebMessageAsJson).RootElement);
        c.Navigate(Origem);
    }

    void Responder(object o) { if (!IsDisposed) web.CoreWebView2?.PostWebMessageAsJson(JsonSerializer.Serialize(o)); }

    async void ProcurarVersao(bool manual)
    {
        try
        {
            if (await Atualizador.Procurar() is { } nova) Responder(new { tipo = "atualizacao", manual, versao = nova.GetProperty("versao"), historico = nova.GetProperty("historico") });
            else if (manual) Responder(new { tipo = "sem-atualizacao", falhou = false });
        }
        // Na checagem automática, sem internet o app segue normal e tenta de novo no próximo minuto.
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or KeyNotFoundException or InvalidOperationException)
        {
            if (manual) Responder(new { tipo = "sem-atualizacao", falhou = true });
        }
    }

    async void Receber(JsonElement m)
    {
        switch (m.GetProperty("tipo").GetString())
        {
            case "motores":
                Responder(new { tipo = "motores", claude = Achar("claude") != null, codex = Achar("codex") != null, versao = Atualizador.Atual.ToString() });
                Responder(new { tipo = "janela", maximizada = WindowState == FormWindowState.Maximized });
                await Atualizador.Limpar();
                break;
            case "ajustes":
                ingles = m.GetProperty("ingles").GetBoolean();
                web.ZoomFactor = Math.Clamp(m.GetProperty("zoom").GetDouble(), 0.5, 2);
                TopMost = m.GetProperty("topo").GetBoolean();
                procurar = m.GetProperty("atualizar").GetBoolean();
                if (procurar) ProcurarVersao(false);
                relogio.Enabled = procurar;
                break;
            case "janela":
                switch (m.GetProperty("acao").GetString())
                {
                    case "minimizar": WindowState = FormWindowState.Minimized; break;
                    case "maximizar": WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; break;
                    case "fechar": Close(); break;
                }
                break;
            case "procurar": ProcurarVersao(true); break;
            case "instalar":
                relogio.Stop();
                try
                {
                    await Atualizador.Instalar(pct => Responder(new { tipo = "baixando", pct }));
                    Reabrir = true;
                    Close();
                }
                catch (Exception e) { relogio.Enabled = procurar; Responder(new { tipo = "falha-atualizacao", texto = Atualizador.Explicar(e) }); }
                break;
            case "tema": BarraEscura(m.GetProperty("escuro").GetBoolean()); break;
            case "cancelar": if (pedidos.TryGetValue(m.GetProperty("id").GetInt32(), out var p)) p.Cancel(); break;
            case "gerar":
                var id = m.GetProperty("id").GetInt32();
                // Lista fechada: o valor vai para a linha de comando.
                var (esforco, limite) = m.GetProperty("esforco").GetString() switch { "high" => ("high", 300), "medium" => ("medium", 150), _ => ("low", 75) };
                using (var cts = new CancellationTokenSource(TimeSpan.FromSeconds(limite)))
                {
                    pedidos[id] = cts;
                    try
                    {
                        var (texto, modelo) = await Gerar(m.GetProperty("motor").GetString()!, m.GetProperty("texto").GetString()!, esforco, cts.Token);
                        Responder(new { tipo = "resposta", id, ok = true, texto, modelo });
                    }
                    catch (OperationCanceledException) { Responder(new { tipo = "resposta", id, ok = false, texto = Tr($"Sem resposta em {limite} segundos.", $"No answer in {limite} seconds.") }); }
                    catch (Exception e) { Responder(new { tipo = "resposta", id, ok = false, texto = e.Message }); }
                    finally { pedidos.TryRemove(id, out _); }
                }
                break;
        }
    }

    static string? Achar(string nome)
    {
        var casa = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        var pastas = (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';', StringSplitOptions.RemoveEmptyEntries)
            .Append(Path.Combine(casa, ".local", "bin"))
            .Append(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "npm"));
        return pastas.SelectMany(d => new[] { ".exe", ".cmd" }.Select(x => Path.Combine(d.Trim('"'), nome + x)))
            .FirstOrDefault(f => Path.IsPathFullyQualified(f) && File.Exists(f));
    }

    // O modelo vem de cada mensagem, não da configuração: um proxy pode responder com outro.
    static (string, string) LerClaude(string saida, string erro)
    {
        var modelo = "";
        foreach (var linha in saida.Split('\n').Where(l => l.StartsWith('{')))
        {
            using var d = JsonDocument.Parse(linha);
            var r = d.RootElement;
            var tipo = r.TryGetProperty("type", out var t) ? t.GetString() : "";
            if (tipo == "assistant" && r.GetProperty("message").TryGetProperty("model", out var mo)) modelo = mo.GetString() ?? "";
            if (tipo != "result") continue;
            var texto = r.TryGetProperty("result", out var re) ? re.GetString() ?? "" : "";
            if (r.TryGetProperty("is_error", out var e) && e.GetBoolean() || texto == "") throw new Exception(texto == "" ? Tr("O Claude terminou sem resposta.", "Claude finished without an answer.") : texto);
            return (texto, modelo);
        }
        throw new Exception(erro == "" ? Tr("O Claude terminou sem resposta.", "Claude finished without an answer.") : erro[^Math.Min(erro.Length, 600)..]);
    }

    // O texto do usuário entra só por stdin, nunca na linha de comando. As duas CLIs rodam sem ferramentas de escrita, em pasta vazia.
    static async Task<(string texto, string modelo)> Gerar(string motor, string texto, string esforco, CancellationToken ct)
    {
        // Modelo rápido primeiro; se a conta não tiver acesso a ele, usa o padrão do Codex.
        if (motor == "codex")
            try { return await Rodar(motor, "-m gpt-6.2-sol ", texto, esforco, ct); } catch (Exception e) when (e is not OperationCanceledException) { }
        return await Rodar(motor, "", texto, esforco, ct);
    }

    static async Task<(string texto, string modelo)> Rodar(string motor, string modelo, string texto, string esforco, CancellationToken ct)
    {
        var args = motor switch
        {
            "claude" => $"-p --safe-mode --effort {esforco} --tools \"\" --no-session-persistence --output-format stream-json --verbose --system-prompt \"You are an expert prompt engineer. Follow the user's output format exactly.\"",
            "codex" => $"exec {modelo}-c model_reasoning_effort={esforco} --skip-git-repo-check --ephemeral --ignore-user-config --ignore-rules --disable shell_tool -s read-only --color never -",
            _ => throw new ArgumentException("Motor desconhecido.")
        };
        var exe = Achar(motor) ?? throw new Exception(Tr($"O programa \"{motor}\" não foi encontrado neste computador.", $"The program \"{motor}\" was not found on this computer."));
        var cmd = exe.EndsWith(".cmd");
        var pasta = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), "Monolito-vazio")).FullName;
        var utf8 = new UTF8Encoding(false);
        using var p = Process.Start(new ProcessStartInfo(cmd ? "cmd.exe" : exe, cmd ? $"/d /s /c \"\"{exe}\" {args}\"" : args)
        {
            WorkingDirectory = pasta, UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
            StandardInputEncoding = utf8, StandardOutputEncoding = utf8, StandardErrorEncoding = utf8
        })!;
        try
        {
            var saida = p.StandardOutput.ReadToEndAsync(ct);
            var erro = p.StandardError.ReadToEndAsync(ct);
            // Se a CLI fechar a entrada antes da hora, o motivo real está na saída dela.
            try { await p.StandardInput.WriteAsync(texto.AsMemory(), ct); p.StandardInput.Close(); } catch (IOException) { }
            await p.WaitForExitAsync(ct);
            var s = (await saida).Trim();
            if (motor == "claude") return LerClaude(s, (await erro).Trim());
            if (p.ExitCode == 0 && s != "") return (s, "");
            var msg = (s + "\n" + (await erro)).Trim();
            throw new Exception(msg == "" ? Tr($"{motor} terminou sem resposta (código {p.ExitCode}).", $"{motor} finished without an answer (code {p.ExitCode}).") : msg[^Math.Min(msg.Length, 600)..]);
        }
        finally { try { if (!p.HasExited) p.Kill(true); } catch (InvalidOperationException) { } }
    }
}
