
import { generateSummary } from "./services/summary.js";

const testSummary = async () => {
  try {
    const transcript = `
      My name is Rahul. I have not been feeling well for
      the last four days. Initially, I had a mild fever,
      but since yesterday it has increased. I also have
      a severe headache, sore throat and weakness.
      Sometimes I have a dry cough. I have been taking
      paracetamol for two days, but there is no improvement.
    `;

    const result = await generateSummary(transcript);

    console.log("Generated Summary:");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("Test failed:", error.message);
  }
};

testSummary();
