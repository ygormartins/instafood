import type {
  DynamoDBStreamEvent,
  DynamoDBStreamHandler,
  DynamoDBRecord,
} from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import type { AttributeValue } from "@aws-sdk/client-dynamodb";

const dynamoClient = new DynamoDBClient();
const documentClient = DynamoDBDocumentClient.from(dynamoClient);

type DynamoItem = Record<string, unknown>;

const processRecord = async (record: DynamoDBRecord): Promise<void> => {
  const { eventName, dynamodb } = record;

  if (!dynamodb) return;

  // const item: DynamoItem = unmarshall(image as Record<string, AttributeValue>);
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
