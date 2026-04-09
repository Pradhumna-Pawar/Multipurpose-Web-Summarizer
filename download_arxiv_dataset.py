from datasets import load_dataset
import pandas as pd

# Download the arXiv split of the scientific_papers dataset
print('Loading dataset...')
dataset = load_dataset('scientific_papers', 'arxiv', trust_remote_code=True)

# Save a sample of the dataset to CSV (for quick inspection)
sample = dataset['train'].select(range(1000))  # You can increase this for more data
sample_df = pd.DataFrame({
    'text': sample['article'],
    'summary': sample['abstract']
})
sample_df.to_csv('arxiv_sample.csv', index=False)
print('Saved arxiv_sample.csv with 1000 samples.')

# Save the full train/validation/test splits as CSV (optional, large files!)
# Uncomment below to save all data
# pd.DataFrame({'text': dataset['train']['article'], 'summary': dataset['train']['abstract']}).to_csv('arxiv_train.csv', index=False)
# pd.DataFrame({'text': dataset['validation']['article'], 'summary': dataset['validation']['abstract']}).to_csv('arxiv_val.csv', index=False)
# pd.DataFrame({'text': dataset['test']['article'], 'summary': dataset['test']['abstract']}).to_csv('arxiv_test.csv', index=False)

print('Done!')
