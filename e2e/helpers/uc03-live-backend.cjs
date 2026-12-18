const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "uc03_fe_e2e_" + tag;
const password = "E2e-" + randomUUID();

let connection;
let migrations;
let app;
let created = false;
let cleaning;
let phase = "configuration";

function tell(message, onSent) {
  if (process.connected) process.send(message, onSent);
  else onSent?.();
}

function cleanup() {
  if (cleaning) return cleaning;
  cleaning = (async () => {
    try {
      if (app) {
        app.getHttpServer().closeAllConnections();
        await app.close();
      }
      if (migrations?.isInitialized) await migrations.destroy();
    } finally {
      try {
        if (created) {
          await connection.query("DROP DATABASE " + schema);
          const [remaining] = await connection.execute(
            "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
            [schema],
          );
          if (remaining.length) throw new Error("Schema is still present");
        }
      } finally {
        await connection?.end();
      }
    }
  })();
  return cleaning;
}

function stop() {
  void cleanup().then(
    () => tell({ type: "cleaned" }, () => process.exit(0)),
    () =>
      tell({ type: "failed", phase: "cleanup", schema }, () => process.exit(1)),
  );
}

async function start() {
  const dotenv = backendRequire("dotenv");
  dotenv.config({ path: resolve(process.cwd(), ".env"), quiet: true });

  const url = new URL(process.env.VITE_API_BASE_URL || "http://127.0.0.1:8080");
  const username = process.env.UC03_MYSQL_USER || process.env.DB_USERNAME;
  const dbPassword = process.env.UC03_MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? "";

  if (
    url.protocol !== "http:" ||
    (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") ||
    !url.port ||
    !username ||
    !/^uc03_fe_e2e_[a-f0-9]{32}$/.test(schema)
  ) {
    throw new Error("Configure a loopback backend URL and local MySQL credentials");
  }

  Object.assign(process.env, {
    DB_HOST: "127.0.0.1",
    DB_PORT: "3306",
    DB_USERNAME: username,
    DB_PASSWORD: dbPassword,
    DB_DATABASE: schema,
    DB_CA: "",
    DB_SSL: "false",
    TYPEORM_SYNC: "false",
    JWT_ACCESS_SECRET: randomUUID(),
    JWT_REFRESH_SECRET: randomUUID(),
    PAYOS_CLIENT_ID: "local-e2e",
    PAYOS_API_KEY: "local-e2e",
    PAYOS_CHECKSUM_KEY: "local-e2e",
    UC02_FCM_ENABLED: "false",
  });

  phase = "initialize disposable MySQL schema";
  const { createConnection } = backendRequire("mysql2/promise");
  connection = await createConnection({
    host: "127.0.0.1",
    port: 3306,
    user: username,
    password: dbPassword,
    connectTimeout: 5000,
  });
  await connection.query("CREATE DATABASE " + schema);
  created = true;

  phase = "apply application migrations";
  const { DataSource } = backendRequire("typeorm");
  const { cliDataSourceOptions } = backendRequire("./dist/data-source");
  migrations = await new DataSource({
    ...cliDataSourceOptions,
    migrations: ["dist/migrations/*.js"],
  }).initialize();
  const applied = await migrations.runMigrations();
  if (!applied.some(({ name }) => name === "AddLocationIsLocked1797552000000")) {
    throw new Error("UC-03 isLocked migration missing");
  }

  phase = "seed UC-03 fixture entities";
  const { TBUserProfile } = backendRequire("./dist/entities/user/user_profile.entity");
  const { TBUserDefault } = backendRequire("./dist/entities/user/user_default.entity");
  const { TBLocationType } = backendRequire("./dist/entities/location/location_type.entity");
  const { TBService } = backendRequire("./dist/entities/service.entity");
  const { TBLocationAddress } = backendRequire("./dist/entities/location/location-address.entity");
  const { TBLocation } = backendRequire("./dist/entities/location/location.entity");
  const { TBLocationMedia } = backendRequire("./dist/entities/location/location_media.entity");
  const { TBLocationService } = backendRequire("./dist/entities/location/location_service.entity");
  const { TBLocationFavourite } = backendRequire("./dist/entities/location/location_favourite.entity");

  const hash = await backendRequire("bcrypt").hash(password, 10);

  const ownerProfile = await migrations.getRepository(TBUserProfile).save({
    fullName: "E2E Host UC03",
    phoneNumber: "0901111222",
    avatarUrl: null,
  });
  const ownerUser = await migrations.getRepository(TBUserDefault).save({
    email: "e2e-uc03-owner-" + tag + "@example.test",
    password: hash,
    userRole: 1,
    status: 0,
    isEmailVerified: true,
    userProfileId: ownerProfile.id,
  });

  const custProfile = await migrations.getRepository(TBUserProfile).save({
    fullName: "E2E Customer UC03",
    phoneNumber: "0903333444",
    avatarUrl: null,
  });
  const customerUser = await migrations.getRepository(TBUserDefault).save({
    email: "e2e-uc03-cust-" + tag + "@example.test",
    password: hash,
    userRole: 2,
    status: 0,
    isEmailVerified: true,
    userProfileId: custProfile.id,
  });

  const locType = await migrations.getRepository(TBLocationType).save({
    name: "Studio",
    code: "STUDIO",
    typeUnit: "phòng",
    canHaveMultiRoom: true,
  });

  const wifi = await migrations.getRepository(TBService).save({
    name: "Wi-Fi tốc độ cao",
    isActive: true,
  });
  const pool = await migrations.getRepository(TBService).save({
    name: "Hồ bơi",
    isActive: true,
  });

  const hanoiAddr = await migrations.getRepository(TBLocationAddress).save({
    fullAddress: "12 Xuân Diệu, Tây Hồ, Hà Nội",
    province: "Hà Nội",
    district: "Tây Hồ",
    country: "Việt Nam",
    lat: 21.06,
    lng: 105.82,
    normalFullAddress: "12 xuan dieu, tay ho, ha noi",
  });
  const saigonAddr = await migrations.getRepository(TBLocationAddress).save({
    fullAddress: "88 Lê Lợi, Quận 1, TP.HCM",
    province: "TP.HCM",
    district: "Quận 1",
    country: "Việt Nam",
    lat: 10.774,
    lng: 106.701,
    normalFullAddress: "88 le loi, quan 1, tp hcm",
  });

  const locRepo = migrations.getRepository(TBLocation);
  const hanoiLocation = await locRepo.save({
    name: "Villa Hồ Tây Live",
    description: "Villa đầy đủ tiện nghi tại Hà Nội",
    ownerId: ownerUser.id,
    price: 900000,
    hourlyPrice: 200000,
    nightlyPrice: 900000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "VND",
    area: 48,
    maxGuestCount: 4,
    locationAddressId: hanoiAddr.id,
    locationTypeId: locType.id,
    quantity: 4,
    averageRating: 4.9,
    isActive: true,
    isLocked: false,
  });

  const saigonLocation = await locRepo.save({
    name: "Loft Quận 1 Live",
    description: "Loft trung tâm Quận 1",
    ownerId: ownerUser.id,
    price: 1200000,
    hourlyPrice: 250000,
    nightlyPrice: 1200000,
    minHours: 2,
    bufferMinutes: 0,
    priceUnit: "VND",
    area: 36,
    maxGuestCount: 2,
    locationAddressId: saigonAddr.id,
    locationTypeId: locType.id,
    quantity: 2,
    averageRating: 4.7,
    isActive: true,
    isLocked: false,
  });

  const unavailableLocation = await locRepo.save({
    name: "Villa Đã Khóa Live",
    description: "Đã khóa trong hệ thống",
    ownerId: ownerUser.id,
    price: 700000,
    hourlyPrice: 150000,
    nightlyPrice: 700000,
    minHours: 1,
    bufferMinutes: 0,
    priceUnit: "VND",
    area: 30,
    maxGuestCount: 2,
    locationAddressId: hanoiAddr.id,
    locationTypeId: locType.id,
    quantity: 1,
    averageRating: 4.0,
    isActive: false,
    isLocked: true,
  });

  await migrations.getRepository(TBLocationMedia).save([
    {
      locationId: hanoiLocation.id,
      type: "IMAGE",
      url: "https://example.com/ht-live.jpg",
      displayOrder: 0,
    },
    {
      locationId: hanoiLocation.id,
      type: "VIDEO",
      url: "https://example.com/ht-tour.mp4",
      displayOrder: 1,
    },
  ]);

  await migrations.getRepository(TBLocationService).save([
    {
      locationId: hanoiLocation.id,
      serviceId: wifi.id,
      isFree: true,
      isActive: true,
    },
    {
      locationId: hanoiLocation.id,
      serviceId: pool.id,
      isFree: true,
      isActive: true,
    },
    {
      locationId: saigonLocation.id,
      serviceId: wifi.id,
      isFree: true,
      isActive: true,
    },
  ]);

  await migrations.getRepository(TBLocationFavourite).save({
    userId: customerUser.id,
    locationId: unavailableLocation.id,
  });

  await migrations.destroy();

  phase = "start real NestJS server";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  initializeTransactionalContext();
  app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.enableCors({ origin: "*", credentials: true });
  await app.listen(Number(url.port), "127.0.0.1");

  if (!process.connected) {
    stop();
    return;
  }

  tell({
    type: "ready",
    customer: { id: customerUser.id, email: customerUser.email },
    password,
    locations: {
      hanoiId: hanoiLocation.id,
      saigonId: saigonLocation.id,
      unavailableId: unavailableLocation.id,
    },
    services: { wifiId: wifi.id, poolId: pool.id },
  });
}

process.once("disconnect", stop);
process.on("message", (message) => {
  if (message === "stop") stop();
});

void start().catch(async (error) => {
  try {
    await cleanup();
    tell({ type: "failed", phase, code: error?.code || error?.message }, () =>
      process.exit(1),
    );
  } catch {
    tell({ type: "failed", phase: "cleanup after " + phase, schema }, () =>
      process.exit(1),
    );
  }
});
