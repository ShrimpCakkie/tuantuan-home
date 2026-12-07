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
private val fields = setOf("profile", "settings", "feedback", "activity", "messages", "discoverStore", "language")
private val collections = setOf("activities", "appeals", "credits", "clubFeedback", "siteFeedback", "messages", "accounts", "registrations")
private const val maxBytes = 1_048_576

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
        write(role, updated)
    }

    @Synchronized
    fun workflow(collection: String, id: String, record: JsonObject) {
        val database = read("workflows")
        val records = database[collection] as? JsonObject ?: buildJsonObject {}
        val old = records[id] as? JsonObject ?: buildJsonObject {}
        write("workflows", JsonObject(database + (collection to JsonObject(records + (id to JsonObject(old + record))))))
    }

    private fun write(role: String, updated: JsonObject) {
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
    "discoverStore" -> data is JsonObject && data.keys == setOf("people", "comments") &&
        data["people"] is JsonObject && data["comments"] is JsonObject
    "language" -> data is JsonPrimitive && data.isString && data.content in setOf("en", "zh-CN")
    else -> false
}

private suspend fun ApplicationCall.json(value: JsonElement) =
    respondText(value.toString(), ContentType.Application.Json)

private suspend fun ApplicationCall.readJson(): JsonElement? {
    if (!request.contentType().match(ContentType.Application.Json)) {
        respond(HttpStatusCode.UnsupportedMediaType)
        return null
    }
    val bytes = receiveChannel().readRemaining((maxBytes + 1).toLong()).readByteArray()
    if (bytes.size > maxBytes) {
        respond(HttpStatusCode.PayloadTooLarge)
        return null
    }
    return runCatching { Json.parseToJsonElement(bytes.decodeToString()) }.getOrNull().also {
        if (it == null) respond(HttpStatusCode.BadRequest)
    }
}

private fun JsonObject.text(key: String) = (this[key] as? JsonPrimitive)?.contentOrNull.orEmpty()
private val usernames = mapOf("20240001" to "student", "20230018" to "organizer", "T0231" to "reviewer", "A0042" to "admin")
private val safeId = Regex("[A-Za-z0-9_-]{1,120}")

fun main() {
    val port = System.getenv("TUANTUAN_API_PORT")?.toInt() ?: 8081
    val store = DemoStore(Path.of(System.getenv("TUANTUAN_DATA_DIR") ?: ".demo-data"))
    val catalog = Json.parseToJsonElement(
        checkNotNull(Thread.currentThread().contextClassLoader.getResourceAsStream("events.json"))
            .bufferedReader(Charsets.UTF_8).use { it.readText() },
    ).jsonObject["events"]!!.jsonArray.map { it.jsonObject }
    fun catalogWithUpdates(): List<JsonObject> {
        val activities = store.read("workflows")["activities"] as? JsonObject ?: buildJsonObject {}
        val approved = activities.values.filterIsInstance<JsonObject>().filter { it.text("status") == "approved" }
        return (approved + catalog).distinctBy { it.text("id") }
    }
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
                val value = call.readJson() ?: return@put
                if (!valid(field, value)) return@put call.respond(HttpStatusCode.BadRequest)
                withContext(Dispatchers.IO) { store.save(role, field, value) }
                call.respond(HttpStatusCode.NoContent)
            }
            get("/api/workflows") {
                call.response.header(HttpHeaders.CacheControl, "no-store")
                call.json(withContext(Dispatchers.IO) { store.read("workflows") })
            }
            put("/api/workflows/{collection}/{id}") {
                val collection = call.parameters["collection"].orEmpty()
                val id = call.parameters["id"].orEmpty()
                if (collection !in collections || !safeId.matches(id)) return@put call.respond(HttpStatusCode.NotFound)
                val value = call.readJson() ?: return@put
                if (value !is JsonObject || value.isEmpty() || value.size > 80) return@put call.respond(HttpStatusCode.BadRequest)
                withContext(Dispatchers.IO) { store.workflow(collection, id, value) }
                call.respond(HttpStatusCode.NoContent)
            }
            post("/api/demo-login") {
                val value = call.readJson() ?: return@post
                if (value !is JsonObject) return@post call.respond(HttpStatusCode.BadRequest)
                val role = usernames[value.text("username").trim().uppercase()]
                if (role == null || value.text("password") != "tuantuan") return@post call.respond(HttpStatusCode.Unauthorized)
                val accounts = withContext(Dispatchers.IO) { store.read("workflows")["accounts"] as? JsonObject }
                val account = accounts?.get(role) as? JsonObject
                if (account?.text("active") == "false") return@post call.respond(HttpStatusCode.Forbidden)
                call.json(buildJsonObject { put("role", role) })
            }
            get("/api/catalog/{id}") {
                val id = call.parameters["id"].orEmpty()
                val match = withContext(Dispatchers.IO) { catalogWithUpdates().any { it.text("id").equals(id, true) } }
                if (!match) return@get call.respond(HttpStatusCode.NotFound)
                call.json(buildJsonObject { put("id", id) })
            }
            post("/api/assistant") {
                val value = call.readJson() ?: return@post
                val query = (value as? JsonObject)?.text("query")?.trim()?.lowercase().orEmpty()
                if (query.isEmpty() || query.length > 300) return@post call.respond(HttpStatusCode.BadRequest)
                val terms = Regex("\\p{IsHan}{2}|[a-z0-9]{2,}").findAll(query).map { it.value }.toList()
                val results = withContext(Dispatchers.IO) {
                    catalogWithUpdates().map { event ->
                        val text = listOf("title", "venue", "category", "department", "summary").joinToString(" ") { event.text(it) }.lowercase()
                        event.text("id") to (if (query in text) 1000 else terms.count { it in text })
                    }.filter { it.second > 0 }.sortedByDescending { it.second }.take(3).map { JsonPrimitive(it.first) }
                }
                call.json(JsonArray(results))
            }
        }
    }.start(wait = true)
}
