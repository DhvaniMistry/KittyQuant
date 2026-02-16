using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using StockTraderBackend.Assets.PriceBar.Services;
using StockTraderBackend.Assets.Repositories;
using StockTraderBackend.Data;
using StockTraderBackend.Portfolios;
using StockTraderBackend.StockAPI;
using StockTraderBackend.Trades;
using StockTraderBackend.Users;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();

builder.Services.AddSingleton<UserRepository>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    var xmlFile = $"{System.Reflection.Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = System.IO.Path.Combine(System.AppContext.BaseDirectory, xmlFile);
    c.IncludeXmlComments(xmlPath);
});

builder.Services.AddScoped<IPriceBarsService, PriceBarsService>();
builder.Services.AddScoped<ISymbolsRepository, SymbolsRepository>();
builder.Services.AddScoped<IPriceBarsRepository, PriceBarsRepository>();


builder.WebHost.UseUrls("http://0.0.0.0:8080");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));
// CHANGE TO ADD SCOPED WHEN THE DB ACTUALLY EXISTS OR IT WILL BE SUPER SLOW
builder.Services.AddSingleton<UserRepository>();
builder.Services.AddSingleton<PortfolioRepository>();
builder.Services.AddSingleton<TradeRepository>();

builder.Services.AddSingleton<PortfolioService>();
builder.Services.AddSingleton<StockAPIService>();
builder.Services.AddSingleton<TradeService>();

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}


app.UseCors("AllowAll");

app.UseAuthorization();

app.UseMiddleware<StockTraderBackend.Middleware.ApiExceptionMiddleware>();

app.MapControllers();

app.Run();