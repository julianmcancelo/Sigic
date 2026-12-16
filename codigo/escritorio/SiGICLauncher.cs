using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

namespace SiGICLauncher
{
    internal static class Program
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static void Main()
        {
            try { SetProcessDPIAware(); } catch { }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool nuevaInstancia;
            using (var mutex = new Mutex(true, "SiGIC_CentroControl_Local_Mutex", out nuevaInstancia))
            {
                if (!nuevaInstancia)
                {
                    MessageBox.Show(
                        "El Centro de Control de SiGIC ya está abierto.\nRevisá la barra de tareas o la bandeja del sistema.",
                        "SiGIC · Centro de Control",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                    return;
                }

                string dirPlataforma = EncontrarPlataforma();
                if (dirPlataforma == null)
                {
                    MessageBox.Show(
                        "No se encontró la carpeta 'codigo\\plataforma' con 'scripts\\dev-local.mjs'.",
                        "SiGIC · Error",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                Application.Run(new VentanaCentroControl(dirPlataforma));
            }
        }

        private static string EncontrarPlataforma()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string[] candidatos =
            {
                Path.Combine(baseDir, "codigo", "plataforma"),
                baseDir
            };

            foreach (string dir in candidatos)
            {
                if (File.Exists(Path.Combine(dir, "scripts", "dev-local.mjs")))
                {
                    return dir;
                }
            }
            return null;
        }
    }

    internal class BotonRedondeado : Button
    {
        public int Radio { get; set; }
        public Color ColorBorde { get; set; }
        public Color ColorHover { get; set; }
        private Color _colorBase;
        private bool _hover;

        public BotonRedondeado()
        {
            Radio = 14;
            ColorBorde = Color.Transparent;
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            Cursor = Cursors.Hand;
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
        }

        public void ConfigurarColores(Color fondo, Color hover, Color texto, Color borde)
        {
            _colorBase = fondo;
            ColorHover = hover;
            BackColor = fondo;
            ForeColor = texto;
            ColorBorde = borde;
        }

        protected override void OnMouseEnter(EventArgs e)
        {
            _hover = true;
            Invalidate();
            base.OnMouseEnter(e);
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            _hover = false;
            Invalidate();
            base.OnMouseLeave(e);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var rect = new Rectangle(0, 0, Width - 1, Height - 1);

            Color fondo = !Enabled
                ? Color.FromArgb(229, 231, 235)
                : (_hover ? ColorHover : (_colorBase.IsEmpty ? BackColor : _colorBase));
            Color texto = !Enabled ? Color.FromArgb(156, 163, 175) : ForeColor;

            using (var path = CrearRectRedondeado(rect, Radio))
            using (var brush = new SolidBrush(fondo))
            {
                e.Graphics.FillPath(brush, path);
                if (ColorBorde != Color.Transparent)
                {
                    using (var pen = new Pen(Enabled ? ColorBorde : Color.FromArgb(209, 213, 219), 1f))
                    {
                        e.Graphics.DrawPath(pen, path);
                    }
                }
            }

            TextRenderer.DrawText(
                e.Graphics,
                Text,
                Font,
                rect,
                texto,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis
            );
        }

        private static GraphicsPath CrearRectRedondeado(Rectangle r, int radio)
        {
            int d = radio * 2;
            var path = new GraphicsPath();
            path.AddArc(r.X, r.Y, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }
    }

    internal class TarjetaWin11 : Panel
    {
        public int Radio { get; set; }
        public Color ColorBorde { get; set; }

        public TarjetaWin11()
        {
            Radio = 16;
            BackColor = Color.White;
            ColorBorde = Color.FromArgb(232, 232, 237);
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var rect = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var path = CrearRectRedondeado(rect, Radio))
            using (var brush = new SolidBrush(BackColor))
            using (var pen = new Pen(ColorBorde, 1f))
            {
                e.Graphics.FillPath(brush, path);
                e.Graphics.DrawPath(pen, path);
            }
        }

        private static GraphicsPath CrearRectRedondeado(Rectangle r, int radio)
        {
            int d = radio * 2;
            var path = new GraphicsPath();
            path.AddArc(r.X, r.Y, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }
    }

    internal class VentanaCentroControl : Form
    {
        private const string UrlLocal = "http://localhost:3000";
        private const int PuertoWeb = 3000;
        private const int PuertoDb = 5432;

        // Paleta editorial SiGIC 1.0 (estilo Apple + Beltrán)
        private static readonly Color CanvasLight = Color.FromArgb(245, 245, 247);
        private static readonly Color TextoPrimario = Color.FromArgb(29, 29, 31);
        private static readonly Color TextoSecundario = Color.FromArgb(110, 110, 115);
        private static readonly Color AcentoWin11 = Color.FromArgb(0, 113, 227);
        private static readonly Color AcentoWin11Hover = Color.FromArgb(0, 119, 237);
        private static readonly Color BordeSuave = Color.FromArgb(232, 232, 237);

        private readonly string _dirPlataforma;
        private readonly string _scriptLocal;
        private readonly string _rutaEnv;
        private readonly string _rutaPgData;
        private readonly string _rutaNodeModules;

        private Process _procesoServidor;
        private NotifyIcon _trayIcon;
        private System.Windows.Forms.Timer _timerEstado;

        private Label _lblEstadoWeb;
        private Label _lblEstadoDb;
        private BotonRedondeado _btnIniciar;
        private BotonRedondeado _btnDetener;
        private BotonRedondeado _btnReiniciar;
        private BotonRedondeado _btnAbrirWeb;
        private BotonRedondeado _btnResetDb;
        private BotonRedondeado _btnActualizar;
        private BotonRedondeado _btnAbrirCarpeta;
        private BotonRedondeado _btnLimpiarLog;
        private CheckBox _chkModoDemo;
        private RichTextBox _txtLog;

        private bool _saliendoDefinitivo;
        private bool _instalandoDeps;
        private bool _ventanaSetupMostrada;

        public VentanaCentroControl(string dirPlataforma)
        {
            _dirPlataforma = dirPlataforma;
            _scriptLocal = Path.Combine(dirPlataforma, "scripts", "dev-local.mjs");
            _rutaEnv = Path.Combine(dirPlataforma, ".env.local");
            _rutaPgData = Path.Combine(dirPlataforma, ".pglite-data");
            _rutaNodeModules = Path.Combine(dirPlataforma, "node_modules");

            InicializarUI();
            InicializarBandeja();
            CargarEstadoModoDemo();

            _timerEstado = new System.Windows.Forms.Timer { Interval = 1400 };
            _timerEstado.Tick += (s, e) => ActualizarIndicadores();
            _timerEstado.Start();
            ActualizarIndicadores();

            AgregarLog("Centro de Control SiGIC listo.");
            AgregarLog("Carpeta detectada: " + _dirPlataforma);
            if (!Directory.Exists(_rutaNodeModules))
            {
                AgregarLog("Nota: falta node_modules. Al presionar 'Iniciar SiGIC' se instalará automáticamente.");
            }
            if (PuertoAbierto(PuertoWeb))
            {
                AgregarLog("Servidor ya activo en " + UrlLocal);
            }
        }

        private void InicializarUI()
        {
            Text = "SiGIC · Centro de Control";
            Size = new Size(820, 620);
            MinimumSize = new Size(740, 540);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = CanvasLight;
            ForeColor = TextoPrimario;
            Font = new Font("Segoe UI", 9.5f);
            Padding = new Padding(20);

            try
            {
                Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch { }

            var layout = new TableLayoutPanel
            {
                Dock = DockStyle.Fill,
                ColumnCount = 1,
                RowCount = 5,
                BackColor = CanvasLight
            };
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 86));  // Header
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 62));  // Estado
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 68));  // Acciones
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 58));  // Opciones
            layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));  // Log

            // 1. Encabezado
            var cardHeader = new TarjetaWin11 { Dock = DockStyle.Fill, Margin = new Padding(0, 0, 0, 10) };
            var picLogo = new PictureBox
            {
                Size = new Size(44, 44),
                Location = new Point(18, 16),
                SizeMode = PictureBoxSizeMode.Zoom
            };
            try { if (Icon != null) picLogo.Image = Icon.ToBitmap(); } catch { }

            var lblTitulo = new Label
            {
                Text = "SiGIC · Centro de Control",
                Font = new Font("Segoe UI Semibold", 15f),
                ForeColor = TextoPrimario,
                AutoSize = true,
                Location = new Point(74, 14)
            };

            var lblSub = new Label
            {
                Text = "Instituto Tecnológico Beltrán · Tecnicatura Superior en Analista de Sistemas",
                Font = new Font("Segoe UI", 9f),
                ForeColor = TextoSecundario,
                AutoSize = true,
                Location = new Point(75, 44)
            };

            var lblBadge = new Label
            {
                Text = "  Local · Sin Docker  ",
                Font = new Font("Segoe UI Semibold", 8.5f),
                ForeColor = AcentoWin11,
                BackColor = Color.FromArgb(239, 246, 255),
                AutoSize = true,
                Padding = new Padding(6, 4, 6, 4),
                Anchor = AnchorStyles.Top | AnchorStyles.Right,
                Location = new Point(620, 24)
            };

            cardHeader.Controls.AddRange(new Control[] { picLogo, lblTitulo, lblSub, lblBadge });

            // 2. Estado en tiempo real
            var cardEstado = new TarjetaWin11 { Dock = DockStyle.Fill, Margin = new Padding(0, 0, 0, 10) };
            _lblEstadoWeb = new Label
            {
                Text = "●  Plataforma Web (3000): Verificando...",
                AutoSize = true,
                Font = new Font("Segoe UI Semibold", 9.5f),
                Location = new Point(20, 16)
            };
            _lblEstadoDb = new Label
            {
                Text = "●  Base Local PGlite (5432): Verificando...",
                AutoSize = true,
                Font = new Font("Segoe UI Semibold", 9.5f),
                Location = new Point(370, 16)
            };
            cardEstado.Controls.Add(_lblEstadoWeb);
            cardEstado.Controls.Add(_lblEstadoDb);

            // 3. Acciones principales
            var cardAcciones = new TarjetaWin11 { Dock = DockStyle.Fill, Margin = new Padding(0, 0, 0, 10), Padding = new Padding(14, 10, 14, 10) };
            var flowAcciones = new FlowLayoutPanel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.White,
                WrapContents = false
            };

            _btnIniciar = new BotonRedondeado { Text = "▶  Iniciar SiGIC", Size = new Size(150, 36), Font = new Font("Segoe UI Semibold", 9.5f), Margin = new Padding(0, 0, 10, 0) };
            _btnIniciar.ConfigurarColores(AcentoWin11, AcentoWin11Hover, Color.White, Color.Transparent);
            _btnIniciar.Click += (s, e) => IniciarServidor(true);

            _btnDetener = new BotonRedondeado { Text = "■  Detener", Size = new Size(120, 36), Font = new Font("Segoe UI Semibold", 9.5f), Margin = new Padding(0, 0, 10, 0) };
            _btnDetener.ConfigurarColores(Color.FromArgb(254, 242, 242), Color.FromArgb(254, 226, 226), Color.FromArgb(185, 28, 28), Color.FromArgb(252, 165, 165));
            _btnDetener.Click += (s, e) => DetenerServidor();

            _btnReiniciar = new BotonRedondeado { Text = "↻  Reiniciar", Size = new Size(120, 36), Font = new Font("Segoe UI Semibold", 9.5f), Margin = new Padding(0, 0, 10, 0) };
            _btnReiniciar.ConfigurarColores(Color.FromArgb(248, 250, 252), Color.FromArgb(241, 245, 249), TextoPrimario, BordeSuave);
            _btnReiniciar.Click += (s, e) => ReiniciarServidor();

            _btnAbrirWeb = new BotonRedondeado { Text = "Abrir en Navegador  ↗", Size = new Size(175, 36), Font = new Font("Segoe UI Semibold", 9.5f), Margin = new Padding(0) };
            _btnAbrirWeb.ConfigurarColores(Color.FromArgb(236, 253, 245), Color.FromArgb(209, 250, 229), Color.FromArgb(4, 120, 87), Color.FromArgb(167, 243, 208));
            _btnAbrirWeb.Click += (s, e) => AbrirNavegador();

            flowAcciones.Controls.AddRange(new Control[] { _btnIniciar, _btnDetener, _btnReiniciar, _btnAbrirWeb });
            cardAcciones.Controls.Add(flowAcciones);

            // 4. Opciones de exposición y mantenimiento
            var cardOpciones = new TarjetaWin11 { Dock = DockStyle.Fill, Margin = new Padding(0, 0, 0, 10), Padding = new Padding(14, 8, 14, 8) };
            var flowOpciones = new FlowLayoutPanel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.White,
                WrapContents = false
            };

            _chkModoDemo = new CheckBox
            {
                Text = "Modo Demo (datos de prueba + admin@demo.com)",
                AutoSize = true,
                ForeColor = TextoPrimario,
                Font = new Font("Segoe UI", 9f),
                Margin = new Padding(2, 7, 22, 0)
            };
            _chkModoDemo.CheckedChanged += (s, e) => GuardarModoDemo();

            _btnActualizar = new BotonRedondeado { Text = "⬇ Actualizar (git pull)", Size = new Size(148, 30), Font = new Font("Segoe UI Semibold", 8.5f), Margin = new Padding(0, 1, 8, 0) };
            _btnActualizar.ConfigurarColores(Color.FromArgb(239, 246, 255), Color.FromArgb(219, 234, 254), AcentoWin11, Color.FromArgb(191, 219, 254));
            _btnActualizar.Click += (s, e) => ActualizarDesdeGit();

            _btnResetDb = new BotonRedondeado { Text = "Reiniciar BD", Size = new Size(100, 30), Font = new Font("Segoe UI", 8.5f), Margin = new Padding(0, 1, 8, 0) };
            _btnResetDb.ConfigurarColores(Color.FromArgb(248, 250, 252), Color.FromArgb(241, 245, 249), TextoPrimario, BordeSuave);
            _btnResetDb.Click += (s, e) => ReiniciarBaseDatos();

            _btnAbrirCarpeta = new BotonRedondeado { Text = "Carpeta", Size = new Size(76, 30), Font = new Font("Segoe UI", 8.5f), Margin = new Padding(0, 1, 8, 0) };
            _btnAbrirCarpeta.ConfigurarColores(Color.FromArgb(248, 250, 252), Color.FromArgb(241, 245, 249), TextoPrimario, BordeSuave);
            _btnAbrirCarpeta.Click += (s, e) => Process.Start(new ProcessStartInfo { FileName = _dirPlataforma, UseShellExecute = true });

            _btnLimpiarLog = new BotonRedondeado { Text = "Limpiar", Size = new Size(72, 30), Font = new Font("Segoe UI", 8.5f), Margin = new Padding(0, 1, 0, 0) };
            _btnLimpiarLog.ConfigurarColores(Color.FromArgb(248, 250, 252), Color.FromArgb(241, 245, 249), TextoSecundario, BordeSuave);
            _btnLimpiarLog.Click += (s, e) => _txtLog.Clear();

            flowOpciones.Controls.AddRange(new Control[] { _chkModoDemo, _btnActualizar, _btnResetDb, _btnAbrirCarpeta, _btnLimpiarLog });
            cardOpciones.Controls.Add(flowOpciones);

            // 5. Consola de actividad
            var cardLog = new TarjetaWin11 { Dock = DockStyle.Fill, Margin = new Padding(0), Padding = new Padding(14, 10, 14, 14) };
            var lblLogTitle = new Label
            {
                Text = "Registro de actividad",
                Font = new Font("Segoe UI Semibold", 9f),
                ForeColor = TextoSecundario,
                Dock = DockStyle.Top,
                Height = 22
            };
            _txtLog = new RichTextBox
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(248, 250, 252),
                ForeColor = Color.FromArgb(30, 41, 59),
                Font = new Font("Cascadia Mono", 8.8f),
                ReadOnly = true,
                BorderStyle = BorderStyle.FixedSingle,
                WordWrap = false
            };
            cardLog.Controls.Add(_txtLog);
            cardLog.Controls.Add(lblLogTitle);

            layout.Controls.Add(cardHeader, 0, 0);
            layout.Controls.Add(cardEstado, 0, 1);
            layout.Controls.Add(cardAcciones, 0, 2);
            layout.Controls.Add(cardOpciones, 0, 3);
            layout.Controls.Add(cardLog, 0, 4);

            Controls.Add(layout);
            FormClosing += VentanaCentroControl_FormClosing;
        }

        private void InicializarBandeja()
        {
            var menu = new ContextMenuStrip();
            menu.Items.Add("Mostrar Centro de Control", null, (s, e) => MostrarVentana());
            menu.Items.Add("Abrir SiGIC (localhost:3000)", null, (s, e) => AbrirNavegador());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Detener y salir", null, (s, e) => SalirDefinitivo());

            _trayIcon = new NotifyIcon
            {
                Icon = Icon ?? SystemIcons.Application,
                Text = "SiGIC · Centro de Control",
                ContextMenuStrip = menu,
                Visible = true
            };
            _trayIcon.DoubleClick += (s, e) => MostrarVentana();
        }

        private void MostrarVentana()
        {
            Show();
            WindowState = FormWindowState.Normal;
            Activate();
        }

        private void VentanaCentroControl_FormClosing(object sender, FormClosingEventArgs e)
        {
            if (_saliendoDefinitivo) return;

            bool corriendo = (_procesoServidor != null && !_procesoServidor.HasExited);
            if (corriendo)
            {
                var r = MessageBox.Show(
                    "SiGIC está en ejecución.\n\n• Sí: Detener SiGIC y cerrar.\n• No: Minimizar a la bandeja del sistema.\n• Cancelar: Volver.",
                    "Cerrar Centro de Control",
                    MessageBoxButtons.YesNoCancel,
                    MessageBoxIcon.Question
                );

                if (r == DialogResult.Cancel) { e.Cancel = true; return; }
                if (r == DialogResult.No)
                {
                    e.Cancel = true;
                    Hide();
                    _trayIcon.ShowBalloonTip(2500, "SiGIC sigue activo", "Hacé doble clic en el ícono para volver al Centro de Control.", ToolTipIcon.Info);
                    return;
                }
                DetenerServidor();
            }

            LimpiarBandeja();
        }

        private void SalirDefinitivo()
        {
            _saliendoDefinitivo = true;
            DetenerServidor();
            LimpiarBandeja();
            Application.Exit();
        }

        private void LimpiarBandeja()
        {
            try
            {
                if (_timerEstado != null) _timerEstado.Stop();
                if (_trayIcon != null)
                {
                    _trayIcon.Visible = false;
                    _trayIcon.Dispose();
                }
            }
            catch { }
        }

        private void ActualizarIndicadores()
        {
            if (IsDisposed) return;
            if (InvokeRequired)
            {
                try { BeginInvoke(new Action(ActualizarIndicadores)); } catch { }
                return;
            }

            bool webOk = PuertoAbierto(PuertoWeb);
            bool dbOk = PuertoAbierto(PuertoDb);
            bool procesoActivo = (_procesoServidor != null && !_procesoServidor.HasExited);

            if (_instalandoDeps)
            {
                _lblEstadoWeb.Text = "●  Instalando dependencias (primera vez)...";
                _lblEstadoWeb.ForeColor = AcentoWin11;
            }
            else if (webOk)
            {
                _lblEstadoWeb.Text = "●  Plataforma Web (3000): En ejecución";
                _lblEstadoWeb.ForeColor = Color.FromArgb(5, 150, 105);
            }
            else if (procesoActivo)
            {
                _lblEstadoWeb.Text = "●  Plataforma Web (3000): Iniciando...";
                _lblEstadoWeb.ForeColor = Color.FromArgb(217, 119, 6);
            }
            else
            {
                _lblEstadoWeb.Text = "●  Plataforma Web (3000): Detenida";
                _lblEstadoWeb.ForeColor = TextoSecundario;
            }

            _lblEstadoDb.Text = dbOk
                ? "●  Base Local PGlite (5432): Activa"
                : "●  Base Local PGlite (5432): Detenida";
            _lblEstadoDb.ForeColor = dbOk ? Color.FromArgb(5, 150, 105) : TextoSecundario;

            _btnIniciar.Enabled = !_instalandoDeps && !procesoActivo && !webOk;
            _btnDetener.Enabled = !_instalandoDeps && procesoActivo;
            _btnReiniciar.Enabled = !_instalandoDeps && procesoActivo;
            _btnAbrirWeb.Enabled = webOk;
        }

        private void IniciarServidor(bool abrirNavegadorAlListo)
        {
            if (_instalandoDeps || (_procesoServidor != null && !_procesoServidor.HasExited)) return;

            if (PuertoAbierto(PuertoWeb))
            {
                AgregarLog("El puerto 3000 ya está en uso.");
                if (abrirNavegadorAlListo) AbrirNavegador();
                return;
            }

            string ejecutableNode = ResolverEjecutableNode();
            if (ejecutableNode == null)
            {
                MessageBox.Show("Node.js no está instalado ni se encontró el runtime portable en 'runtime\\node'.\nInstalá Node.js LTS o incluí la carpeta 'runtime\\node' junto a SiGIC.exe.", "SiGIC", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            if (ejecutableNode != "node")
            {
                AgregarLog("Node.js del sistema no detectado: usando Node.js portable (" + ejecutableNode + ").");
            }

            if (!Directory.Exists(_rutaNodeModules))
            {
                _instalandoDeps = true;
                ActualizarIndicadores();
                AgregarLog("Primera ejecución detectada: instalando dependencias (npm install)...");

                var hiloInstall = new Thread(() =>
                {
                    bool ok = EjecutarNpmInstall();
                    _instalandoDeps = false;
                    ActualizarIndicadores();
                    if (ok)
                    {
                        AgregarLog("Dependencias instaladas correctamente. Iniciando SiGIC...");
                        try { BeginInvoke(new Action(() => ArrancarProcesoNode(abrirNavegadorAlListo))); } catch { }
                    }
                    else
                    {
                        AgregarLog("Error al instalar dependencias. Revisá tu conexión a internet e intentá nuevamente.");
                    }
                });
                hiloInstall.IsBackground = true;
                hiloInstall.Start();
                return;
            }

            ArrancarProcesoNode(abrirNavegadorAlListo);
        }

        private bool EjecutarNpmInstall()
        {
            try
            {
                string dirPortable = ResolverDirectorioNodePortable();
                string comandoNpm = (!ExisteNodeEnSistema() && dirPortable != null)
                    ? "\"" + Path.Combine(dirPortable, "npm.cmd") + "\" install"
                    : "npm.cmd install";

                var psi = new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = "/c " + comandoNpm,
                    WorkingDirectory = _dirPlataforma,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };
                AplicarEntornoNode(psi);
                using (var p = new Process { StartInfo = psi })
                {
                    p.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AgregarLog(e.Data); };
                    p.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AgregarLog(e.Data); };
                    p.Start();
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    p.WaitForExit();
                    return p.ExitCode == 0;
                }
            }
            catch (Exception ex)
            {
                AgregarLog("Error ejecutando npm install: " + ex.Message);
                return false;
            }
        }

        private void ArrancarProcesoNode(bool abrirNavegadorAlListo)
        {
            AgregarLog("Iniciando PGlite + Next.js (node scripts/dev-local.mjs)...");

            string ejecutableNode = ResolverEjecutableNode() ?? "node";
            var psi = new ProcessStartInfo
            {
                FileName = ejecutableNode,
                Arguments = "\"" + _scriptLocal + "\"",
                WorkingDirectory = _dirPlataforma,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true
            };
            AplicarEntornoNode(psi);

            _procesoServidor = new Process { StartInfo = psi, EnableRaisingEvents = true };
            _procesoServidor.OutputDataReceived += (s, e) =>
            {
                if (string.IsNullOrEmpty(e.Data)) return;
                AgregarLog(e.Data);
                DetectarClaveSetupEnLog(e.Data);
            };
            _procesoServidor.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AgregarLog("[info] " + e.Data); };
            _procesoServidor.Exited += (s, e) => AgregarLog("Servidor detenido.");

            _procesoServidor.Start();
            _procesoServidor.BeginOutputReadLine();
            _procesoServidor.BeginErrorReadLine();
            ActualizarIndicadores();

            if (abrirNavegadorAlListo)
            {
                var hilo = new Thread(() =>
                {
                    var sw = Stopwatch.StartNew();
                    while (sw.ElapsedMilliseconds < 35000)
                    {
                        if (_procesoServidor == null || _procesoServidor.HasExited) return;
                        if (PuertoAbierto(PuertoWeb))
                        {
                            AbrirNavegador();
                            return;
                        }
                        Thread.Sleep(400);
                    }
                });
                hilo.IsBackground = true;
                hilo.Start();
            }
        }

        private void DetenerServidor()
        {
            if (_procesoServidor == null || _procesoServidor.HasExited) return;
            AgregarLog("Deteniendo servidor SiGIC y PGlite...");
            try
            {
                var killer = Process.Start(new ProcessStartInfo
                {
                    FileName = "taskkill",
                    Arguments = "/PID " + _procesoServidor.Id + " /T /F",
                    UseShellExecute = false,
                    CreateNoWindow = true
                });
                if (killer != null) killer.WaitForExit(4000);
            }
            catch (Exception ex)
            {
                AgregarLog("Error al detener: " + ex.Message);
            }
            _procesoServidor = null;
            ActualizarIndicadores();
        }

        private void ReiniciarServidor()
        {
            DetenerServidor();
            Thread.Sleep(500);
            IniciarServidor(false);
        }

        private string EncontrarRaizGit()
        {
            var dir = new DirectoryInfo(_dirPlataforma);
            while (dir != null)
            {
                if (Directory.Exists(Path.Combine(dir.FullName, ".git"))) return dir.FullName;
                dir = dir.Parent;
            }
            return null;
        }

        private void ActualizarDesdeGit()
        {
            string raizGit = EncontrarRaizGit();
            if (raizGit == null)
            {
                MessageBox.Show("No se encontró un repositorio Git (.git) en esta carpeta.", "Actualizar SiGIC", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            bool estabaCorriendo = (_procesoServidor != null && !_procesoServidor.HasExited);
            if (estabaCorriendo) DetenerServidor();

            _btnActualizar.Enabled = false;
            AgregarLog("Actualizando repositorio desde GitHub (git pull)...");

            var hilo = new Thread(() =>
            {
                try
                {
                    var psi = new ProcessStartInfo
                    {
                        FileName = "cmd.exe",
                        Arguments = "/c git pull",
                        WorkingDirectory = raizGit,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };
                    using (var p = new Process { StartInfo = psi })
                    {
                        p.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AgregarLog("[git] " + e.Data); };
                        p.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) AgregarLog("[git] " + e.Data); };
                        p.Start();
                        p.BeginOutputReadLine();
                        p.BeginErrorReadLine();
                        p.WaitForExit();
                        AgregarLog(p.ExitCode == 0 ? "Actualización completada." : "git pull terminó con código " + p.ExitCode);
                    }
                }
                catch (Exception ex)
                {
                    AgregarLog("Error al ejecutar git pull: " + ex.Message);
                }
                finally
                {
                    try
                    {
                        BeginInvoke(new Action(() =>
                        {
                            _btnActualizar.Enabled = true;
                            if (estabaCorriendo) IniciarServidor(false);
                        }));
                    }
                    catch { }
                }
            });
            hilo.IsBackground = true;
            hilo.Start();
        }

        private void ReiniciarBaseDatos()
        {
            var r = MessageBox.Show(
                "Esto detendrá SiGIC y borrará la base de datos local (.pglite-data) para empezar desde cero.\n\n¿Deseás continuar?",
                "Reiniciar Base de Datos Local",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Warning
            );
            if (r != DialogResult.Yes) return;

            DetenerServidor();
            Thread.Sleep(500);

            try
            {
                if (Directory.Exists(_rutaPgData))
                {
                    Directory.Delete(_rutaPgData, true);
                    AgregarLog("Base de datos local (.pglite-data) eliminada.");
                }
                else
                {
                    AgregarLog("La base de datos local ya estaba vacía.");
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("No se pudo borrar .pglite-data:\n" + ex.Message, "SiGIC", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private bool _cargandoDemo;
        private void CargarEstadoModoDemo()
        {
            _cargandoDemo = true;
            try
            {
                if (File.Exists(_rutaEnv))
                {
                    string contenido = File.ReadAllText(_rutaEnv);
                    _chkModoDemo.Checked = Regex.IsMatch(contenido, @"^\s*DEMO_MODE\s*=\s*""?true""?", RegexOptions.Multiline | RegexOptions.IgnoreCase);
                }
            }
            catch { }
            _cargandoDemo = false;
        }

        private void GuardarModoDemo()
        {
            if (_cargandoDemo) return;
            try
            {
                string val = _chkModoDemo.Checked ? "true" : "false";
                string contenido = File.Exists(_rutaEnv) ? File.ReadAllText(_rutaEnv) : "";
                contenido = ReemplazarOAgregarEnv(contenido, "DEMO_MODE", "\"" + val + "\"");
                contenido = ReemplazarOAgregarEnv(contenido, "NEXT_PUBLIC_DEMO_MODE", "\"" + val + "\"");
                File.WriteAllText(_rutaEnv, contenido);
                AgregarLog("Modo Demo actualizado a " + val + " (reiniciá SiGIC para aplicar).");
            }
            catch (Exception ex)
            {
                AgregarLog("No se pudo actualizar .env.local: " + ex.Message);
            }
        }

        private static string ReemplazarOAgregarEnv(string contenido, string clave, string valor)
        {
            var regex = new Regex(@"^\s*" + Regex.Escape(clave) + @"\s*=.*$", RegexOptions.Multiline);
            string linea = clave + "=" + valor;
            if (regex.IsMatch(contenido)) return regex.Replace(contenido, linea);
            if (contenido.Length > 0 && !contenido.EndsWith("\n")) contenido += "\n";
            return contenido + linea + "\n";
        }

        private void AgregarLog(string texto)
        {
            if (IsDisposed) return;
            if (InvokeRequired)
            {
                try { BeginInvoke(new Action<string>(AgregarLog), texto); } catch { }
                return;
            }
            _txtLog.AppendText("[" + DateTime.Now.ToString("HH:mm:ss") + "] " + texto + Environment.NewLine);
            _txtLog.SelectionStart = _txtLog.TextLength;
            _txtLog.ScrollToCaret();
        }

        private void DetectarClaveSetupEnLog(string linea)
        {
            if (_ventanaSetupMostrada || string.IsNullOrEmpty(linea)) return;
            var m = Regex.Match(linea, @"SIGIC_SETUP_KEY[^\:]*:\s*([A-Za-z0-9_-]+)");
            if (!m.Success) return;
            _ventanaSetupMostrada = true;
            string clave = m.Groups[1].Value.Trim();
            try
            {
                BeginInvoke(new Action(() => MostrarVentanaClaveYResend(clave)));
            }
            catch { }
        }

        private void MostrarVentanaClaveYResend(string claveSetup)
        {
            string resendActual = "";
            try
            {
                if (File.Exists(_rutaEnv))
                {
                    string contenido = File.ReadAllText(_rutaEnv);
                    var m = Regex.Match(contenido, @"^RESEND_API_KEY=""?([^""\r\n]+)""?", RegexOptions.Multiline);
                    if (m.Success) resendActual = m.Groups[1].Value.Trim();
                }
            }
            catch { }

            using (var dlg = new Form())
            {
                dlg.Text = "SiGIC · Configuración Inicial Local";
                dlg.Size = new Size(490, 355);
                dlg.FormBorderStyle = FormBorderStyle.FixedDialog;
                dlg.MaximizeBox = false;
                dlg.MinimizeBox = false;
                dlg.StartPosition = FormStartPosition.CenterParent;
                dlg.BackColor = CanvasLight;
                dlg.ForeColor = TextoPrimario;
                dlg.Font = new Font("Segoe UI", 9.5f);
                dlg.Padding = new Padding(20);
                try { dlg.Icon = Icon; } catch { }

                var lblTitulo = new Label
                {
                    Text = "Clave de instalación inicial (SIGIC_SETUP_KEY)",
                    Font = new Font("Segoe UI", 11f, FontStyle.Bold),
                    ForeColor = TextoPrimario,
                    AutoSize = true,
                    Location = new Point(22, 18)
                };

                var lblSub = new Label
                {
                    Text = "Copiá esta clave para pegarla en el Paso 3 del asistente web:",
                    ForeColor = TextoSecundario,
                    AutoSize = true,
                    Location = new Point(22, 44)
                };

                var txtClave = new TextBox
                {
                    Text = claveSetup,
                    ReadOnly = true,
                    Font = new Font("Consolas", 13f, FontStyle.Bold),
                    TextAlign = HorizontalAlignment.Center,
                    BackColor = Color.White,
                    ForeColor = Color.FromArgb(0, 32, 56),
                    Location = new Point(22, 72),
                    Size = new Size(290, 32)
                };

                var btnCopiar = new BotonRedondeado
                {
                    Text = "Copiar clave",
                    Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                    Location = new Point(322, 70),
                    Size = new Size(130, 34)
                };
                btnCopiar.ConfigurarColores(AcentoWin11, AcentoWin11Hover, Color.White, Color.Transparent);
                btnCopiar.Click += (s, e) =>
                {
                    try
                    {
                        Clipboard.SetText(claveSetup);
                        btnCopiar.Text = "¡Copiada!";
                    }
                    catch { }
                };

                var sep = new Panel
                {
                    BackColor = BordeSuave,
                    Location = new Point(22, 122),
                    Size = new Size(430, 1)
                };

                var lblResendTitulo = new Label
                {
                    Text = "API Key de Resend (opcional)",
                    Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                    ForeColor = TextoPrimario,
                    AutoSize = true,
                    Location = new Point(22, 138)
                };

                var lblResendSub = new Label
                {
                    Text = "Si querés enviar correos reales (invitaciones y OTP), pegá tu clave re_...\nSi lo dejás vacío, SiGIC funciona igual en modo local.",
                    ForeColor = TextoSecundario,
                    Size = new Size(430, 36),
                    Location = new Point(22, 162)
                };

                var txtResend = new TextBox
                {
                    Text = resendActual,
                    Font = new Font("Consolas", 10f),
                    BackColor = Color.White,
                    ForeColor = TextoPrimario,
                    Location = new Point(22, 206),
                    Size = new Size(430, 28)
                };

                var btnOmitir = new BotonRedondeado
                {
                    Text = "Omitir / Cerrar",
                    Font = new Font("Segoe UI", 9.5f),
                    Location = new Point(176, 258),
                    Size = new Size(132, 36)
                };
                btnOmitir.ConfigurarColores(Color.White, Color.FromArgb(241, 245, 249), TextoPrimario, BordeSuave);
                btnOmitir.Click += (s, e) => dlg.Close();

                var btnGuardar = new BotonRedondeado
                {
                    Text = "Guardar en .env",
                    Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                    Location = new Point(318, 258),
                    Size = new Size(134, 36)
                };
                btnGuardar.ConfigurarColores(AcentoWin11, AcentoWin11Hover, Color.White, Color.Transparent);
                btnGuardar.Click += (s, e) =>
                {
                    string apiKey = txtResend.Text.Trim();
                    if (!string.IsNullOrEmpty(apiKey))
                    {
                        GuardarResendEnEnv(apiKey);
                        AgregarLog("RESEND_API_KEY guardada en .env.local.");
                    }
                    dlg.Close();
                };

                dlg.Controls.AddRange(new Control[]
                {
                    lblTitulo, lblSub, txtClave, btnCopiar, sep,
                    lblResendTitulo, lblResendSub, txtResend, btnOmitir, btnGuardar
                });

                dlg.ShowDialog(this);
            }
        }

        private void GuardarResendEnEnv(string apiKey)
        {
            try
            {
                string contenido = File.Exists(_rutaEnv) ? File.ReadAllText(_rutaEnv) : "";
                if (Regex.IsMatch(contenido, @"^RESEND_API_KEY=", RegexOptions.Multiline))
                {
                    contenido = Regex.Replace(contenido, @"^RESEND_API_KEY=.*$", "RESEND_API_KEY=\"" + apiKey + "\"", RegexOptions.Multiline);
                }
                else
                {
                    if (contenido.Length > 0 && !contenido.EndsWith("\n")) contenido += Environment.NewLine;
                    contenido += "RESEND_API_KEY=\"" + apiKey + "\"" + Environment.NewLine;
                }
                if (!Regex.IsMatch(contenido, @"^EMAIL_FROM=", RegexOptions.Multiline))
                {
                    contenido += "EMAIL_FROM=\"SiGIC <no-responder@notificaciones.sigic.com.ar>\"" + Environment.NewLine;
                }
                File.WriteAllText(_rutaEnv, contenido);
            }
            catch (Exception ex)
            {
                AgregarLog("No se pudo guardar RESEND_API_KEY en .env.local: " + ex.Message);
            }
        }

        private static bool ExisteNodeEnSistema()
        {
            try
            {
                var p = new Process
                {
                    StartInfo = new ProcessStartInfo
                    {
                        FileName = "node",
                        Arguments = "-v",
                        UseShellExecute = false,
                        CreateNoWindow = true
                    }
                };
                p.Start();
                p.WaitForExit(3000);
                return p.ExitCode == 0;
            }
            catch { return false; }
        }

        private string ResolverDirectorioNodePortable()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string[] candidatos =
            {
                Path.Combine(baseDir, "runtime", "node"),
                Path.Combine(_dirPlataforma, "runtime", "node")
            };
            foreach (string dir in candidatos)
            {
                if (File.Exists(Path.Combine(dir, "node.exe"))) return dir;
            }
            return null;
        }

        private string ResolverEjecutableNode()
        {
            if (ExisteNodeEnSistema()) return "node";
            string dirPortable = ResolverDirectorioNodePortable();
            return dirPortable != null ? Path.Combine(dirPortable, "node.exe") : null;
        }

        private void AplicarEntornoNode(ProcessStartInfo psi)
        {
            if (ExisteNodeEnSistema()) return;
            string dirPortable = ResolverDirectorioNodePortable();
            if (dirPortable == null) return;
            string pathActual = psi.EnvironmentVariables.ContainsKey("PATH")
                ? psi.EnvironmentVariables["PATH"]
                : Environment.GetEnvironmentVariable("PATH") ?? "";
            psi.EnvironmentVariables["PATH"] = dirPortable + ";" + pathActual;
        }

        private static bool PuertoAbierto(int puerto)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect("127.0.0.1", puerto, null, null);
                    bool ok = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(250));
                    if (!ok) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch { return false; }
        }

        private static void AbrirNavegador()
        {
            try
            {
                Process.Start(new ProcessStartInfo { FileName = UrlLocal, UseShellExecute = true });
            }
            catch { }
        }
    }
}
