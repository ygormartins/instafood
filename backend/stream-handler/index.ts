import type {
  DynamoDBStreamEvent,
  DynamoDBStreamHandler,
  DynamoDBRecord,
} from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import type { AttributeValue } from "@aws-sdk/client-dynamodb";
import type { Product } from "../src/types.js";
import { TABLE_NAME } from "../src/db/tables.js";

const dynamoClient = new DynamoDBClient();
const documentClient = DynamoDBDocumentClient.from(dynamoClient);

type DynamoItem = Record<string, unknown>;

const processRecord = async (record: DynamoDBRecord): Promise<void> => {
  const { eventName, dynamodb } = record;

  if (!dynamodb) return;

  if (record.eventName === "MODIFY") return;

  const marshelleditem =
    record.eventName === "INSERT" ? dynamodb.NewImage : dynamodb.OldImage;

  const item = unmarshall(marshelleditem as Record<string, AttributeValue>);

  if (item.entity !== "product") return;

  const product = item as Product;

  const updateCommand = new UpdateCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${product.store_id}`,
      SK: `GROUP#${product.group_id}`,
    },
    UpdateExpression: "ADD product_count :count",
    ExpressionAttributeValues: {
      ":count": record.eventName === "INSERT" ? 1 : -1,
    },
  });

  await dynamoClient.send(updateCommand);
};

export const handler: DynamoDBStreamHandler = async (
  event: DynamoDBStreamEvent
) => {
  const failures: Array<{ itemIdentifier: string }> = [];

  await Promise.allSettled(
    event.Records.map(async (record) => {
      const sequenceNumber = record.dynamodb?.SequenceNumber;

      try {
        await processRecord(record);
      } catch (err) {
        console.error(
          `Falha ao processar record ${sequenceNumber}:`,
          err instanceof Error ? err.message : err
        );

        if (sequenceNumber) {
          failures.push({ itemIdentifier: sequenceNumber });
        }
      }
    })
  );

  return { batchItemFailures: failures };
};
