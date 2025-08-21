import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuidv4 } from "uuid";

// Server-side only - these are not exposed to client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME!;

interface GenerateUrlRequest {
  deviceId: string;
}

interface GenerateUrlResponse {
  uploadUrl: string;
  objectKey: string;
  s3ConsoleUrl: string;
}

export async function POST(request: NextRequest) {
  try {
    const { deviceId }: GenerateUrlRequest = await request.json();

    if (!deviceId || deviceId.trim() === "") {
      return NextResponse.json(
        { error: "Device ID is required" },
        { status: 400 }
      );
    }

    // Validate environment variables
    if (
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY ||
      !process.env.S3_BUCKET_NAME
    ) {
      console.error("Missing required environment variables");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    // Generate UUID without hyphens
    const uuid = uuidv4().replace(/-/g, "");
    const objectKey = `${deviceId}/${uuid}`;

    // Create pre-signed URL for upload
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: objectKey,
      ContentType: "application/octet-stream",
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 3600 * 12,
    }); // 12 hour expiration

    // Generate AWS S3 console URL
    const region = process.env.AWS_REGION || "us-east-1";
    const s3ConsoleUrl = `https://s3.console.aws.amazon.com/s3/object/${BUCKET_NAME}?region=${region}&prefix=${encodeURIComponent(
      objectKey
    )}`;

    const response: GenerateUrlResponse = {
      uploadUrl,
      objectKey,
      s3ConsoleUrl,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error generating pre-signed URL:", error);
    return NextResponse.json(
      { error: "Failed to generate pre-signed URL" },
      { status: 500 }
    );
  }
}
