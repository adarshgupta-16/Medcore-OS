FROM eclipse-temurin:21-jdk

WORKDIR /app

COPY lib/ ./lib/
COPY src/ ./src/
COPY web/ ./web/

RUN mkdir -p bin data \
    && find src -name "*.java" > sources.txt \
    && javac -cp "lib/*" -d bin @sources.txt \
    && rm sources.txt

EXPOSE 8080

CMD ["java", "--enable-native-access=ALL-UNNAMED", "-cp", "bin:lib/*", "com.hospital.Main"]
