import { pgTable } from 'drizzle-orm/pg-core';
import { describe, expect, test } from 'vitest';
import { createSchemaFactory, createSelectSchema } from '../src';

describe('ISO date validation - runtime validation', () => {
	test('ISO date mode validates date strings correctly', () => {
		const factory = createSchemaFactory({ dateMode: 'iso' });
		const table = pgTable('test', ({ date, timestamp, time, serial }) => ({
			id: serial().primaryKey(),
			date: date({ mode: 'string' }).notNull(),
			timestamp: timestamp({ mode: 'string' }).notNull(),
			time: time().notNull(),
		}));

		const schema = factory.createSelectSchema(table);

		// Valid ISO formats should pass
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-01-15',
				timestamp: '2025-01-15T14:30:00Z',
				time: '14:30:00',
			})
		).not.toThrow();

		// Invalid date format should fail
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-1-15', // Missing leading zero
				timestamp: '2025-01-15T14:30:00Z',
				time: '14:30:00',
			})
		).toThrow();

		// Invalid date should fail
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-01-32', // Invalid day
				timestamp: '2025-01-15T14:30:00Z',
				time: '14:30:00',
			})
		).toThrow();

		// Invalid timestamp format should fail
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-01-15',
				timestamp: '2025-01-15 14:30:00', // Space instead of T
				time: '14:30:00',
			})
		).toThrow();

		// Invalid time format should fail
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-01-15',
				timestamp: '2025-01-15T14:30:00Z',
				time: '2:30:00', // Missing leading zero
			})
		).toThrow();
	});

	test('Default mode accepts any string', () => {
		const table = pgTable('test', ({ date, serial }) => ({
			id: serial().primaryKey(),
			date: date({ mode: 'string' }).notNull(),
		}));

		const schema = createSelectSchema(table);

		// Any string format should pass in default mode
		expect(() =>
			schema.parse({
				id: 1,
				date: '2025-1-15', // Missing leading zero - should pass
			})
		).not.toThrow();

		expect(() =>
			schema.parse({
				id: 1,
				date: 'invalid date', // Any string - should pass
			})
		).not.toThrow();
	});

	test('ISO datetime accepts UTC format', () => {
		const factory = createSchemaFactory({ dateMode: 'iso' });
		const table = pgTable('test', ({ timestamp, serial }) => ({
			id: serial().primaryKey(),
			timestamp: timestamp({ mode: 'string' }).notNull(),
		}));

		const schema = factory.createSelectSchema(table);

		// UTC timezone (Z suffix) - valid
		expect(() =>
			schema.parse({
				id: 1,
				timestamp: '2025-01-15T14:30:00Z',
			})
		).not.toThrow();

		// With milliseconds and UTC
		expect(() =>
			schema.parse({
				id: 1,
				timestamp: '2025-01-15T14:30:00.123Z',
			})
		).not.toThrow();

		// Without timezone - should fail (z.iso.datetime requires Z by default)
		expect(() =>
			schema.parse({
				id: 1,
				timestamp: '2025-01-15T14:30:00',
			})
		).toThrow();

		// With timezone offset instead of Z - should fail by default
		expect(() =>
			schema.parse({
				id: 1,
				timestamp: '2025-01-15T14:30:00+00:00',
			})
		).toThrow();
	});
});
