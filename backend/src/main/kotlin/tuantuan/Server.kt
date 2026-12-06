package tuantuan

import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.utils.io.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.io.readByteArray
import kotlinx.serialization.json.*
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardCopyOption.*
import java.time.Instant

private val demoRoles = setOf("student", "organizer", "reviewer", "admin")
private val fields = setOf("profile", "settings", "feedback", "activity", "messages")
private const val maxBytes = 262_144

internal class DemoStore(private val directory: Path) {
    @Synchronized
    fun read(role: String): JsonObject {
        val file = directory.resolve("$role.json")
        return if (Files.exists(file)) Json.parseToJsonElement(Files.readString(file)).jsonObject else buildJsonObject {}
    }

    @Synchronized
    fun save(role: String, field: String, value: JsonElement) {
        val record = read(role) + (field to value)
        val updated = JsonObject(if (field == "profile")
            record + ("profileUpdatedAt" to JsonPrimitive(Instant.now().toString()))
        else record)
        Files.createDirectories(directory)
        val temporary = Files.createTempFile(directory, "$role-", ".tmp")
        try {
            Files.writeString(temporary, updated.toString())
            Files.move(temporary, directory.resolve("$role.json"), ATOMIC_MOVE, REPLACE_EXISTING)
        } finally {
            Files.deleteIfExists(temporary)
        }
    }
}

private fun valid(field: String, data: JsonElement): Boolean = when (field) {
    "profile" -> data is JsonObject && data.keys == setOf("displayName", "department", "email", "phone") &&
        mapOf("displayName" to 60, "department" to 100, "email" to 254, "phone" to 30).all { (name, limit) ->
            val value = data[name] as? JsonPrimitive
            value?.isString == true && value.content.length <= limit &&
                (name != "displayName" || value.content.isNotBlank()) &&
                (name != "email" || value.content.isEmpty() || Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+").matches(value.content))
        }
    "settings" -> data is JsonObject && data.size <= 48 && data.values.all {
        it is JsonPrimitive && (it.booleanOrNull != null || it.isString && it.content.length <= 48)
    }
    "feedback" -> data is JsonPrimitive && data.isString && data.content.length <= 1000
    "activity" -> data is JsonObject && data.keys == setOf("recent", "favorites", "registrations", "comments") &&
        listOf("recent", "favorites", "registrations").all { name ->
            val ids = data[name] as? JsonArray
            ids != null && ids.size <= 200 && ids.all { it is JsonPrimitive && it.isString && it.content.length <= 120 }
        } && data["comments"] is JsonObject
    "messages" -> data is JsonObject && data.keys == setOf("read", "messages") &&
        data["read"] is JsonArray && data["messages"] is JsonArray
    else -> false
}

private suspend fun ApplicationCall.json(value: JsonElement) =
    respondText(value.toString(), ContentType.Application.Json)

fun main() {
    val port = System.getenv("TUANTUAN_API_PORT")?.toInt() ?: 8081
    val store = DemoStore(Path.of(System.getenv("TUANTUAN_DATA_DIR") ?: ".demo-data"))
    embeddedServer(Netty, host = "127.0.0.1", port = port) {
        routing {
            get("/api/health") { call.json(buildJsonObject { put("status", "ok") }) }
            get("/api/demo-state") {
                call.response.header(HttpHeaders.CacheControl, "no-store")
                call.json(withContext(Dispatchers.IO) { JsonObject(demoRoles.associateWith(store::read)) })
            }
            put("/api/demo-state/{role}/{field}") {
                val role = call.parameters["role"] ?: ""
                val field = call.parameters["field"] ?: ""
                if (role !in demoRoles || field !in fields) return@put call.respond(HttpStatusCode.NotFound)
                if (!call.request.contentType().match(ContentType.Application.Json))
                    return@put call.respond(HttpStatusCode.UnsupportedMediaType)
                val bytes = call.receiveChannel().readRemaining((maxBytes + 1).toLong()).readByteArray()
                if (bytes.size > maxBytes) return@put call.respond(HttpStatusCode.PayloadTooLarge)
                val value = runCatching { Json.parseToJsonElement(bytes.decodeToString()) }.getOrNull()
                if (value == null || !valid(field, value)) return@put call.respond(HttpStatusCode.BadRequest)
                withContext(Dispatchers.IO) { store.save(role, field, value) }
                call.respond(HttpStatusCode.NoContent)
            }
        }
    }.start(wait = true)
}
