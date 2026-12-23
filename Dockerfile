FROM maven:3.9-eclipse-temurin-17 AS builder
COPY . /app
WORKDIR /app
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -pl -web clean install -Dspring.profiles.active=h2

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=builder --chown=1001:0 /app/main/target/fitsinn-main-*.jar ./app.jar

USER 1001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
