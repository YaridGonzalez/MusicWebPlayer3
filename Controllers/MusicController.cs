using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Hosting;
using System.IO;
using System.Linq;

namespace MusicWebPlayer3.Controllers
{
    public class MusicController : Controller
    {
        private readonly IWebHostEnvironment _environment;
        private readonly string _musicPath;
        private readonly string _soundsPath;

        public MusicController(IWebHostEnvironment environment)
        {
            _environment = environment;
            _musicPath = Path.Combine(_environment.WebRootPath, "music");
            _soundsPath = Path.Combine(_environment.WebRootPath, "sonidos");
        }

        // === NUEVO: Acceso protegido ===
        public IActionResult Access()
        {
            return View();
        }

        public IActionResult RadioTest()
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return RedirectToAction("Access");
            }
            return View();
        }

        [HttpPost]
        public IActionResult VerifyAccess(string magicWord)
        {
            if (string.Equals(magicWord, "blue", StringComparison.OrdinalIgnoreCase))
            {
                HttpContext.Session.SetString("PlayerAccess", "granted");
                return RedirectToAction("Index");
            }

            ModelState.AddModelError("magicWord", "Palabra mágica incorrecta.");
            return View("Access");
        }

        // === Protege Index ===
        public IActionResult Index()
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return RedirectToAction("Access");
            }
            var musicFiles = RetrieveMusicFiles();
            return View(musicFiles);
        }

        // === Protege endpoints JSON ===
        [HttpGet]
        public IActionResult GetMusicFiles()
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return Unauthorized();
            }
            var musicFiles = RetrieveMusicFiles();
            return Json(musicFiles);
        }

        [HttpGet]
        public IActionResult GetSoundFiles()
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return Unauthorized();
            }
            if (!Directory.Exists(_soundsPath))
            {
                return Json(new string[0]);
            }

            var soundFiles = Directory.GetFiles(_soundsPath, "*.mp3")
                                      .Select(Path.GetFileName)
                                      .ToArray();
            return Json(soundFiles);
        }

        // === NUEVO: Endpoint para pistas locales del cliente (usado por Play Clientes) ===
        [HttpGet]
        public IActionResult ObtenerPistasLocales()
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return Unauthorized();
            }

            var clienteAudioPath = Path.Combine(_environment.WebRootPath, "audio");

            if (!Directory.Exists(clienteAudioPath))
            {
                return Json(new object[0]);
            }

            var archivos = Directory.GetFiles(clienteAudioPath, "*.mp3", SearchOption.TopDirectoryOnly)
                                    .Select(ruta => new
                                    {
                                        nombre = Path.GetFileName(ruta),
                                        url = Url.Content("~/music_clientes/" + Path.GetFileName(ruta))
                                    })
                                    .ToArray();

            return Json(archivos);
        }

        // === Las demás acciones también deben protegerse si exponen contenido ===
        [HttpGet]
        public IActionResult Play(string fileName)
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return Unauthorized();
            }
            if (string.IsNullOrEmpty(fileName))
                return BadRequest("Nombre de archivo requerido");

            var filePath = Path.Combine(_musicPath, fileName);

            if (!System.IO.File.Exists(filePath))
                return NotFound("Archivo no encontrado");

            var fileBytes = System.IO.File.ReadAllBytes(filePath);
            var contentType = GetContentType(fileName);

            return File(fileBytes, contentType, fileName);
        }

        [HttpGet]
        public IActionResult GetFileInfo(string fileName)
        {
            if (HttpContext.Session.GetString("PlayerAccess") != "granted")
            {
                return Unauthorized();
            }
            if (string.IsNullOrEmpty(fileName))
                return BadRequest("Nombre de archivo requerido");

            var filePath = Path.Combine(_musicPath, fileName);

            if (!System.IO.File.Exists(filePath))
                return NotFound("Archivo no encontrado");

            var fileInfo = new FileInfo(filePath);
            var musicInfo = new
            {
                Name = Path.GetFileNameWithoutExtension(fileName),
                FileName = fileName,
                Size = fileInfo.Length,
                Duration = "0:00",
                Extension = Path.GetExtension(fileName).ToLower()
            };

            return Json(musicInfo);
        }

        // === Métodos privados (sin cambios) ===
        private List<object> RetrieveMusicFiles()
        {
            var musicFiles = new List<object>();

            if (!Directory.Exists(_musicPath))
                Directory.CreateDirectory(_musicPath);

            var supportedExtensions = new[] { ".mp3", ".wav", ".ogg", ".m4a", ".flac" };
            var files = Directory.GetFiles(_musicPath)
                                 .Where(f => supportedExtensions.Contains(Path.GetExtension(f).ToLower()))
                                 .OrderBy(f => f)
                                 .ToList();

            foreach (var file in files)
            {
                var fileInfo = new FileInfo(file);
                musicFiles.Add(new
                {
                    Name = Path.GetFileNameWithoutExtension(file),
                    FileName = Path.GetFileName(file),
                    Size = fileInfo.Length,
                    Duration = "0:00",
                    Extension = Path.GetExtension(file).ToLower()
                });
            }

            return musicFiles;
        }

        private string GetContentType(string fileName)
        {
            var extension = Path.GetExtension(fileName).ToLower();
            return extension switch
            {
                ".mp3" => "audio/mpeg",
                ".wav" => "audio/wav",
                ".ogg" => "audio/ogg",
                ".m4a" => "audio/mp4",
                ".flac" => "audio/flac",
                _ => "application/octet-stream"
            };
        }
    }
}