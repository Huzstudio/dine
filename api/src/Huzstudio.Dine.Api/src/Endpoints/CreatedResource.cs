using System.Text.Json.Nodes;
using Huzstudio.AspNetCore;
namespace Huzstudio.Dine;

public sealed class CreatedResource(string location, JsonNode value) : IResult
{
    public async Task ExecuteAsync(HttpContext context)
    {
        context.Response.OnStarting(() => { if (context.Response.StatusCode == 200) { context.Response.StatusCode = 201; context.Response.Headers.Location = location; } return Task.CompletedTask; });
        await HuzstudioApiResults.Json(JsonData.Wire(value)).ExecuteAsync(context);
    }
}
