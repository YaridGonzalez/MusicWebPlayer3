var builder = WebApplication.CreateBuilder(args);

// Agregar servicios MVC
builder.Services.AddControllersWithViews();

// 👇 AGREGAR SESIONES (necesario para recordar que el usuario ingresó la palabra mágica)
builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(30); // Tiempo de inactividad
    options.Cookie.HttpOnly = true;                // Solo accesible por HTTP (no por JS)
    options.Cookie.IsEssential = true;             // Necesario para cumplir con GDPR/cookies
});

var app = builder.Build();

// Configuración del pipeline HTTP
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();

// 👇 HABILITAR SESIONES (debe ir DESPUÉS de UseStaticFiles y ANTES de UseRouting)
app.UseSession();

app.UseRouting();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");
    //pattern: "{controller=Music}/{action=RadioTest}/{id?}");

app.Run();