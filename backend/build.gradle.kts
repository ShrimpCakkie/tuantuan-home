plugins {
    kotlin("jvm") version "2.2.20"
    application
}

repositories { mavenCentral() }

dependencies {
    implementation("io.ktor:ktor-server-netty:3.3.1")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")
    runtimeOnly("ch.qos.logback:logback-classic:1.5.18")
}

application { mainClass.set("tuantuan.ServerKt") }
kotlin { jvmToolchain(21) }
tasks.processResources { from("../src/events.json") }
